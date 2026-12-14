import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { gitCommits } from "../src/adapters/git/commit.ts";
import { git } from "../src/adapters/git/inspect.ts";
import { gitWorktrees } from "../src/adapters/git/workspace.ts";
import { checkChange, type ChangePolicy } from "../src/domain/change.ts";
import { prepareWorkspace, type Lease, type Leases } from "../src/application/prepare-workspace.ts";
import {
  writeChange,
  type Commits,
  type WriteIntent,
  type WriteLog,
  type WriteRequest,
} from "../src/application/reconcile-write.ts";

const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const policy: ChangePolicy = { allowedPaths: ["src/"], deletions: [], approvedTools: ["npm test"] };
const checks = [{ tool: "npm test", passed: true }];

async function fixture() {
  const base = mkdtempSync(join(tmpdir(), "orchestra-commit-"));
  folders.push(base);
  const root = join(base, "repo");
  mkdirSync(root);
  await git(root, ["init", "-q", "-b", "main"]);
  await git(root, ["config", "user.name", "Test"]);
  await git(root, ["config", "user.email", "test@example.invalid"]);
  writeFileSync(join(root, "README.md"), "project\n");
  await git(root, ["add", "README.md"]);
  await git(root, ["commit", "-q", "-m", "H0"]);
  const head = (await git(root, ["rev-parse", "HEAD"])).trim();
  const owned = new Map<string, Lease>();
  const leases: Leases = {
    holder: async (key, workspace) => owned.get(key + "|" + workspace),
    async claim(lease) {
      const held = owned.get(lease.repositoryKey + "|" + lease.workspace) ?? lease;
      owned.set(lease.repositoryKey + "|" + lease.workspace, held);
      return held;
    },
    release: async (lease) => owned.delete(lease.repositoryKey + "|" + lease.workspace),
  };
  const request = { root, path: join(base, "ws"), runId: "R1", leaseToken: "token-R1", base: head };
  const opened = await prepareWorkspace(gitWorktrees, leases, request);
  assert.ok(opened.ok);
  const workspace = opened.lease.workspace;
  mkdirSync(join(workspace, "src"));
  writeFileSync(join(workspace, "src", "a.ts"), "export const a = 1;\n");
  await git(workspace, ["add", "src/a.ts"]);
  const proposed = (await git(workspace, ["write-tree"])).trim();
  const intents = new Map<string, WriteIntent>();
  const crash = { finish: false };
  const log: WriteLog = {
    async record(intent) {
      const kept = intents.get(intent.operationKey) ?? intent;
      intents.set(intent.operationKey, kept);
      return kept;
    },
    find: async (key) => intents.get(key),
    async finish(key, newHead) {
      const intent = intents.get(key);
      if (intent) intents.set(key, { ...intent, newHead });
      if (crash.finish) throw Error("acknowledgement lost");
    },
  };
  const write: WriteRequest = {
    lease: opened.lease,
    operationKey: "op-1",
    message: "Implement a",
    checks,
    policy,
  };
  const since = async () =>
    Number((await git(workspace, ["rev-list", "--count", head + "..HEAD"])).trim());
  const hook = (body: string) =>
    writeFileSync(join(root, ".git", "hooks", "pre-commit"), "#!/bin/sh\n" + body + "\n", {
      mode: 0o755,
    });
  return { base, root, head, workspace, proposed, leases, intents, crash, log, write, since, hook };
}

type Fixture = Awaited<ReturnType<typeof fixture>>;
const run = (f: Fixture, commits: Commits = gitCommits, request = f.write) =>
  writeChange({ commits, leases: f.leases, log: f.log }, request);
const parents = async (f: Fixture) =>
  (await git(f.workspace, ["rev-list", "--parents", "-n", "1", "HEAD"])).trim().split(" ").slice(1);

test("US4 a lost acknowledgement adopts the same H1 exactly once with H0 as parent", async () => {
  const f = await fixture();
  f.crash.finish = true;
  await assert.rejects(run(f));
  f.crash.finish = false;
  const adopted = await run(f);
  assert.ok(adopted.ok);
  assert.equal(adopted.adopted, true);
  assert.deepEqual(await parents(f), [f.head]);
  assert.equal((await git(f.workspace, ["rev-parse", "HEAD^{tree}"])).trim(), f.proposed);
  assert.deepEqual(await run(f), adopted);
  assert.equal(await f.since(), 1);
  assert.equal(f.intents.get("op-1")?.newHead, adopted.head);
});

test("US5 a failed hook, an extra staged path or a moved HEAD is never accepted", async () => {
  for (let repeat = 0; repeat < 2; repeat++) {
    const failing = await fixture();
    failing.hook("exit 1");
    assert.deepEqual(await run(failing), { ok: false, reason: "commit-failed" });
    assert.equal(await failing.since(), 0);
    assert.equal(
      (await git(failing.workspace, ["diff", "--cached", "--name-only"])).trim(),
      "src/a.ts",
    );
    rmSync(join(failing.root, ".git", "hooks", "pre-commit"));
    assert.ok((await run(failing)).ok);

    const extra = await fixture();
    writeFileSync(join(extra.workspace, "notes.txt"), "user notes\n");
    extra.hook("git add notes.txt");
    assert.deepEqual(await run(extra), { ok: false, reason: "paused" });
    assert.equal(extra.intents.get("op-1")?.newHead, undefined);
    assert.equal(readFileSync(join(extra.workspace, "notes.txt"), "utf8"), "user notes\n");

    const moved = await fixture();
    const racing: Commits = {
      ...gitCommits,
      async commit(workspace, message) {
        const tree = moved.head + "^{tree}";
        const other = (
          await git(workspace, ["commit-tree", tree, "-p", moved.head, "-m", "other"])
        ).trim();
        await git(workspace, ["update-ref", "HEAD", other]);
        await gitCommits.commit(workspace, message);
      },
    };
    assert.deepEqual(await run(moved, racing), { ok: false, reason: "paused" });
    assert.equal(moved.intents.get("op-1")?.newHead, undefined);
    assert.equal(await moved.since(), 2);
    assert.ok(existsSync(join(moved.workspace, "src", "a.ts")));
  }
});

test("US6 a different tree on the expected parent needs reconciliation without follow-up writes", async () => {
  for (let repeat = 0; repeat < 2; repeat++) {
    const f = await fixture();
    const record = f.log.record;
    f.log.record = async (intent) => {
      const kept = await record(intent);
      writeFileSync(join(f.workspace, "src", "b.ts"), "export const b = 2;\n");
      await git(f.workspace, ["add", "src/b.ts"]);
      await git(f.workspace, ["commit", "-q", "-m", "injected"]);
      return kept;
    };
    assert.deepEqual(await run(f), { ok: false, reason: "paused" });
    const injected = (await git(f.workspace, ["rev-parse", "HEAD"])).trim();
    assert.deepEqual(await run(f), { ok: false, reason: "paused" });
    assert.equal((await git(f.workspace, ["rev-parse", "HEAD"])).trim(), injected);
    assert.deepEqual(await parents(f), [f.head]);
    assert.equal(await f.since(), 1);
    assert.equal(f.intents.get("op-1")?.newHead, undefined);
  }
});

test("T016 repeated and reopened commit observations agree and stay redacted", async () => {
  const outcomes: string[] = [];
  for (let repeat = 0; repeat < 2; repeat++) {
    const f = await fixture();
    const written = await run(f);
    assert.ok(written.ok);
    const stale = await run(f, gitCommits, {
      ...f.write,
      lease: { ...f.write.lease, leaseToken: "old" },
    });
    assert.deepEqual(stale, { ok: false, reason: "held" });
    const reopened = f.intents.get("op-1");
    assert.deepEqual(reopened, {
      operationKey: "op-1",
      leaseToken: "token-R1",
      parentSha: f.head,
      proposedTree: f.proposed,
      paths: ["src/a.ts"],
      checkEvidence: checks,
      newHead: written.head,
    });
    const stored = JSON.stringify([...f.intents.values()]);
    for (const unrelated of ["export const", "project", "test@example.invalid"])
      assert.ok(!stored.includes(unrelated));
    assert.ok(!stored.includes(JSON.stringify(f.workspace).slice(1, -1)));
    outcomes.push(
      JSON.stringify([written.adopted, stale, reopened?.paths, reopened?.checkEvidence]),
    );
  }
  assert.equal(outcomes[0], outcomes[1]);
});

test("US4 the change rules refuse unchanged, unsafe or unchecked proposals", () => {
  const change = (path: string, status = "A", mode = "100644") => ({
    parentTree: "T0",
    proposedTree: "T1",
    paths: [{ path, status, mode }],
    checks,
  });
  const cases = [
    [{ ...change("src/a.ts"), proposedTree: "T0" }, { reason: "unchanged" }],
    [change("src/.env"), { reason: "secret", path: "src/.env" }],
    [change("config/deploy.pem"), { reason: "secret", path: "config/deploy.pem" }],
    [change("src/link", "A", "120000"), { reason: "unsafe-mode", path: "src/link" }],
    [change("docs/a.md"), { reason: "unexpected-path", path: "docs/a.md" }],
    [change("src/old.ts", "D", "000000"), { reason: "unexpected-deletion", path: "src/old.ts" }],
    [{ ...change("src/a.ts"), checks: [] }, { reason: "unchecked" }],
    [
      { ...change("src/a.ts"), checks: [{ tool: "npm test", passed: false }] },
      { reason: "unchecked" },
    ],
    [
      { ...change("src/a.ts"), checks: [{ tool: "curl", passed: true }] },
      { reason: "unapproved-tool" },
    ],
  ] as const;
  for (const [proposal, refusal] of cases)
    assert.deepEqual(checkChange(proposal, policy), { ok: false, ...refusal });
  assert.deepEqual(checkChange(change("src/a.ts"), policy), { ok: true });
  assert.deepEqual(
    checkChange(change("src/old.ts", "D", "000000"), { ...policy, deletions: ["src/old.ts"] }),
    { ok: true },
  );
});
