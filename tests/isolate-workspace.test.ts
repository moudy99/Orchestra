import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { git } from "../src/adapters/git/inspect.ts";
import { gitWorktrees } from "../src/adapters/git/workspace.ts";
import {
  prepareWorkspace,
  releaseWorkspace,
  type Lease,
  type Leases,
  type WorkspaceRequest,
} from "../src/application/prepare-workspace.ts";

const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const identity = ["-c", "user.name=Test", "-c", "user.email=test@example.invalid"];

async function fixture() {
  const base = mkdtempSync(join(tmpdir(), "orchestra-ws-"));
  folders.push(base);
  const root = join(base, "repo");
  mkdirSync(root);
  mkdirSync(join(base, "work"));
  await git(root, ["init", "-q", "-b", "main"]);
  writeFileSync(join(root, "a.txt"), "original\n");
  await git(root, ["add", "a.txt"]);
  await git(root, [...identity, "commit", "-q", "-m", "H0"]);
  writeFileSync(join(root, "a.txt"), "user edit\n");
  writeFileSync(join(root, "notes.txt"), "untracked\n");
  const head = (await git(root, ["rev-parse", "HEAD"])).trim();
  const user = () => [readFileSync(join(root, "a.txt")), readFileSync(join(root, "notes.txt"))];
  const owned = new Map<string, Lease>();
  const leases: Leases = {
    async claim(lease) {
      const key = lease.repositoryKey + "|" + lease.workspace;
      const held = owned.get(key) ?? lease;
      owned.set(key, held);
      return held;
    },
    async release(lease) {
      return owned.delete(lease.repositoryKey + "|" + lease.workspace);
    },
  };
  const request = (runId = "R1", path = join(base, "work", "ws")): WorkspaceRequest => ({
    root,
    path,
    runId,
    leaseToken: "token-" + runId,
    base: head,
  });
  return { base, root, head, user, leases, request };
}

const prepare = (f: Awaited<ReturnType<typeof fixture>>, request = f.request()) =>
  prepareWorkspace(gitWorktrees, f.leases, request);
const worktrees = async (root: string) =>
  (await git(root, ["worktree", "list", "--porcelain"])).match(/^worktree /gm)?.length;

test("US1 one owned workspace opens at H0 and user files stay byte-identical", async () => {
  const f = await fixture();
  const before = f.user();
  const opened = await prepare(f);
  assert.ok(opened.ok);
  assert.equal(opened.adopted, false);
  const workspace = opened.lease.workspace;
  assert.equal((await git(workspace, ["rev-parse", "HEAD"])).trim(), f.head);
  assert.deepEqual(f.user(), before);
  const again = await prepare(f);
  assert.deepEqual(again, { ...opened, adopted: true });
  assert.equal(await worktrees(f.root), 2);
});

test("US2 a competing claim, moved parent or unsafe location is refused", async () => {
  for (let run = 0; run < 2; run++) {
    const f = await fixture();
    const opened = await prepare(f);
    assert.ok(opened.ok);
    assert.deepEqual(await prepare(f, f.request("R2")), { ok: false, reason: "held" });
    const inside = f.request("R3", join(f.root, "nested"));
    assert.deepEqual(await prepare(f, inside), { ok: false, reason: "inside-project" });
    assert.deepEqual(await prepare(f, f.request("bad/run")), { ok: false, reason: "invalid" });
    const workspace = opened.lease.workspace;
    writeFileSync(join(workspace, "b.txt"), "work\n");
    await git(workspace, ["add", "b.txt"]);
    await git(workspace, [...identity, "commit", "-q", "-m", "moved"]);
    const moved = (await git(workspace, ["rev-parse", "HEAD"])).trim();
    assert.deepEqual(await prepare(f), { ok: false, reason: "moved" });
    const pending = f.request("R4", join(f.base, "work", "ws4"));
    const { key } = await gitWorktrees.inspect(f.root);
    const workspace4 = await gitWorktrees.canonical(pending.path);
    const lost = { runId: "R4", leaseToken: "token-R4", expectedParent: f.head };
    await f.leases.claim({ ...lost, repositoryKey: key, workspace: workspace4 });
    await git(f.root, [...identity, "commit", "-q", "--allow-empty", "-m", "H0b"]);
    assert.deepEqual(await prepare(f, { ...pending, base: "main" }), {
      ok: false,
      reason: "moved",
    });
    assert.equal((await git(workspace, ["rev-parse", "HEAD"])).trim(), moved);
    assert.equal(await worktrees(f.root), 2);
  }
});

test("US3 an alternate path is the same workspace and rollback keeps user work", async () => {
  for (let run = 0; run < 2; run++) {
    const f = await fixture();
    const before = f.user();
    symlinkSync(join(f.base, "work"), join(f.base, "alias"), "junction");
    const opened = await prepare(f);
    assert.ok(opened.ok);
    const alias = f.request("R2", join(f.base, "alias", "ws"));
    assert.deepEqual(await prepare(f, alias), { ok: false, reason: "held" });
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, alias), "held");
    writeFileSync(join(opened.lease.workspace, "draft.txt"), "unsaved\n");
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "dirty");
    assert.equal(readFileSync(join(opened.lease.workspace, "draft.txt"), "utf8"), "unsaved\n");
    rmSync(join(opened.lease.workspace, "draft.txt"));
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "released");
    assert.equal(await worktrees(f.root), 1);
    assert.deepEqual(f.user(), before);
    assert.ok((await prepare(f, alias)).ok);
  }
});
