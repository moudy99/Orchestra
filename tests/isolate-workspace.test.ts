import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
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
  const lost = { release: false };
  const leases: Leases = {
    holder: async (repositoryKey, workspace) => owned.get(repositoryKey + "|" + workspace),
    async claim(lease) {
      const key = lease.repositoryKey + "|" + lease.workspace;
      const held = owned.get(key) ?? lease;
      owned.set(key, held);
      return held;
    },
    async release(lease) {
      const key = lease.repositoryKey + "|" + lease.workspace;
      if (lost.release || owned.get(key)?.leaseToken !== lease.leaseToken) return false;
      return owned.delete(key);
    },
  };
  const request = (runId = "R1", path = join(base, "work", "ws")): WorkspaceRequest => ({
    root,
    path,
    runId,
    leaseToken: "token-" + runId,
    base: head,
  });
  return { base, root, head, user, leases, request, owned, lost };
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
    symlinkSync(opened.lease.workspace, join(f.base, "work", "link"), "junction");
    const link = f.request("R2", join(f.base, "work", "link"));
    assert.deepEqual(await prepare(f, link), { ok: false, reason: "held" });
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, alias), "held");
    const never = f.request("R5", join(f.base, "work", "never"));
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, never), "absent");
    assert.equal(f.owned.size, 1);
    writeFileSync(join(opened.lease.workspace, "draft.txt"), "unsaved\n");
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "dirty");
    assert.equal(readFileSync(join(opened.lease.workspace, "draft.txt"), "utf8"), "unsaved\n");
    rmSync(join(opened.lease.workspace, "draft.txt"));
    f.lost.release = true;
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "held");
    assert.equal(await worktrees(f.root), 1);
    assert.equal(f.owned.size, 1);
    f.lost.release = false;
    assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "released");
    assert.equal(f.owned.size, 0);
    assert.deepEqual(f.user(), before);
    assert.ok((await prepare(f, alias)).ok);
  }
});

test("REV-001 a failed preparation leaves no lease on a path it never owned", async () => {
  const f = await fixture();
  const other = join(f.base, "work", "other");
  await git(f.root, ["worktree", "add", "-q", "-b", "someone", other, f.head]);
  assert.deepEqual(await prepare(f, f.request("R1", other)), { ok: false, reason: "occupied" });
  mkdirSync(join(f.base, "work", "full"));
  writeFileSync(join(f.base, "work", "full", "keep.txt"), "user\n");
  const full = f.request("R2", join(f.base, "work", "full"));
  assert.deepEqual(await prepare(f, full), { ok: false, reason: "occupied" });
  assert.equal(f.owned.size, 0);
  assert.equal(readFileSync(join(f.base, "work", "full", "keep.txt"), "utf8"), "user\n");
  assert.ok((await prepare(f, f.request("R3", other.replace("other", "fresh")))).ok);
});

test("PR 35 review 2 a failed removal keeps the lease and a foreign create is occupied", async () => {
  const f = await fixture();
  assert.ok((await prepare(f)).ok);
  const stuck = { ...gitWorktrees, remove: () => Promise.reject(new Error("locked")) };
  await assert.rejects(releaseWorkspace(stuck, f.leases, f.request()));
  assert.equal(f.owned.size, 1);
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "released");
  const raced = join(f.base, "work", "raced");
  const racing = {
    ...gitWorktrees,
    async create(top: string, path: string): Promise<boolean> {
      await git(top, ["worktree", "add", "-q", "-b", "someone", path, f.head]);
      throw new Error("already exists");
    },
  };
  const result = await prepareWorkspace(racing, f.leases, f.request("R2", raced));
  assert.deepEqual(result, { ok: false, reason: "occupied" });
  assert.equal(f.owned.size, 0);
});

test("PR 35 review 3 a released run reopens its kept branch and case follows the filesystem", async () => {
  const f = await fixture();
  assert.ok((await prepare(f)).ok);
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "released");
  const reopened = await prepare(f);
  assert.ok(reopened.ok);
  const workspace = reopened.lease.workspace;
  writeFileSync(join(workspace, "c.txt"), "kept\n");
  await git(workspace, ["add", "c.txt"]);
  await git(workspace, [...identity, "commit", "-q", "-m", "kept"]);
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "released");
  assert.deepEqual(await prepare(f), { ok: false, reason: "moved" });
  assert.equal(readFileSync(join(workspace, "c.txt"), "utf8").trim(), "kept");
  const upperPath = join(f.base, "REPO");
  const caseInsensitive =
    existsSync(upperPath) &&
    statSync(upperPath).ino === statSync(join(f.base, "repo")).ino &&
    statSync(upperPath).dev === statSync(join(f.base, "repo")).dev;
  const upper = await prepare(f, f.request("R2", upperPath));
  assert.equal(upper.ok, !caseInsensitive);
});

test("PR 35 review 4 release ignores the base and a missing parent folder resolves", async () => {
  const f = await fixture();
  const deep = f.request("R1", join(f.base, "work", "new", "deep", "ws"));
  const opened = await prepare(f, deep);
  assert.ok(opened.ok);
  const gone = { ...deep, base: "no-such-ref" };
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, gone), "released");
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, gone), "absent");
  assert.equal(f.owned.size, 0);
  const nested = f.request("R2", join(f.root, "missing", "ws"));
  assert.deepEqual(await prepare(f, nested), { ok: false, reason: "inside-project" });
});

test("PR 35 review 5 a project path is refused before its base and Git failures keep their cause", async () => {
  const f = await fixture();
  const nested = { ...f.request("R1", join(f.root, "nested")), base: "no-such-ref" };
  assert.deepEqual(await prepare(f, nested), { ok: false, reason: "inside-project" });
  await assert.rejects(git(f.base, ["rev-parse", "HEAD"]), (error: Error) => {
    const cause = error.cause as { code: number; stderr: string };
    return cause.code === 128 && /not a git repository/i.test(cause.stderr);
  });
});

test("PR 35 review 6 a deleted workspace folder still releases and keeps its branch", async () => {
  const f = await fixture();
  const opened = await prepare(f);
  assert.ok(opened.ok);
  rmSync(opened.lease.workspace, { recursive: true, force: true });
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "released");
  assert.equal(f.owned.size, 0);
  assert.equal(await worktrees(f.root), 1);
  assert.match(await git(f.root, ["branch", "--list", "orchestra/R1"]), /orchestra\/R1/);
});

test("T008 repeated and reopened workspace observations agree and stay redacted", async () => {
  const outcomes: string[] = [];
  for (let run = 0; run < 2; run++) {
    const f = await fixture();
    const before = f.user();
    const opened = await prepare(f);
    assert.ok(opened.ok);
    const refused = await prepare(f, f.request("R2"));
    assert.deepEqual(refused, { ok: false, reason: "held" });
    const { top } = await gitWorktrees.inspect(f.root);
    const reopened = await f.leases.holder(opened.lease.repositoryKey, opened.lease.workspace);
    assert.deepEqual(reopened, opened.lease);
    const fields = ["expectedParent", "leaseToken", "repositoryKey", "runId", "workspace"];
    assert.deepEqual(Object.keys(reopened ?? {}).sort(), fields);
    const tree = (await gitWorktrees.list(top)).find((w) => w.path === opened.lease.workspace);
    assert.deepEqual([tree?.branch, tree?.head], ["refs/heads/orchestra/R1", f.head]);
    const stored = JSON.stringify([...f.owned.values()]);
    for (const unrelated of ["user edit", "untracked", "test@example.invalid"])
      assert.ok(!stored.includes(unrelated));
    assert.deepEqual(f.user(), before);
    assert.equal(await worktrees(f.root), 2);
    const real = JSON.stringify(await gitWorktrees.canonical(f.base)).slice(1, -1);
    outcomes.push(
      JSON.stringify([opened, refused]).replaceAll(real, "<base>").replaceAll(f.head, "<H0>"),
    );
  }
  assert.equal(outcomes[0], outcomes[1]);
});

test("PR 35 review 9 a deleted folder is recreated and the run's branch elsewhere is occupied", async () => {
  const f = await fixture();
  const opened = await prepare(f);
  assert.ok(opened.ok);
  rmSync(opened.lease.workspace, { recursive: true, force: true });
  assert.deepEqual(await prepare(f), { ...opened, adopted: false });
  assert.equal((await git(opened.lease.workspace, ["rev-parse", "HEAD"])).trim(), f.head);
  const elsewhere = f.request("R1", join(f.base, "work", "ws2"));
  assert.deepEqual(await prepare(f, elsewhere), { ok: false, reason: "occupied" });
  assert.equal(f.owned.size, 1);
  assert.equal(await worktrees(f.root), 2);
});

test("PR 35 review 10 an ignored file keeps the workspace and a file at the path is occupied", async () => {
  const f = await fixture();
  writeFileSync(join(f.root, ".git", "info", "exclude"), "*.local\n");
  const opened = await prepare(f);
  assert.ok(opened.ok);
  writeFileSync(join(opened.lease.workspace, "secret.local"), "keep\n");
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, f.request()), "dirty");
  assert.equal(readFileSync(join(opened.lease.workspace, "secret.local"), "utf8"), "keep\n");
  writeFileSync(join(f.base, "work", "file"), "user\n");
  const file = f.request("R2", join(f.base, "work", "file"));
  assert.deepEqual(await prepare(f, file), { ok: false, reason: "occupied" });
  const through = f.request("R3", join(f.base, "work", "file", "sub"));
  assert.deepEqual(await prepare(f, through), { ok: false, reason: "occupied" });
  assert.equal(f.owned.size, 1);
});

test("PR 35 review 12 relative workspace and root paths are invalid", async () => {
  const f = await fixture();
  const relative = { ...f.request(), path: "work/ws" };
  assert.deepEqual(await prepare(f, relative), { ok: false, reason: "invalid" });
  const root = { ...f.request(), root: "repo" };
  assert.equal(await releaseWorkspace(gitWorktrees, f.leases, root), "invalid");
  assert.equal(f.owned.size, 0);
});
