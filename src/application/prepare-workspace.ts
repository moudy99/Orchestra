export type Worktree = Readonly<{ path: string; head: string; branch: string; missing: boolean }>;
export type Worktrees = {
  inspect(root: string): Promise<Readonly<{ top: string; key: string }>>;
  canonical(path: string): Promise<string>;
  commitId(root: string, revision: string): Promise<string>;
  list(top: string): Promise<readonly Worktree[]>;
  create(top: string, path: string, branch: string, base: string): Promise<boolean>;
  clean(path: string): Promise<boolean>;
  remove(top: string, path: string): Promise<void>;
};
export type Lease = Readonly<{
  repositoryKey: string;
  workspace: string;
  runId: string;
  leaseToken: string;
  expectedParent: string;
}>;
export type Leases = {
  // Atomically keep or record the lease for one canonical workspace.
  claim(lease: Lease): Promise<Lease>;
  holder(repositoryKey: string, workspace: string): Promise<Lease | undefined>;
  release(lease: Lease): Promise<boolean>;
};
export type WorkspaceRequest = Readonly<{
  root: string;
  path: string;
  runId: string;
  leaseToken: string;
  base: string;
}>;
export type Prepared =
  | Readonly<{ ok: true; lease: Lease; adopted: boolean }>
  | Readonly<{ ok: false; reason: "invalid" | "held" | "inside-project" | "moved" | "occupied" }>;

const branchOf = (runId: string) => "orchestra/" + runId;
const refOf = (runId: string) => "refs/heads/" + branchOf(runId);
const safeRun = /^[A-Za-z0-9_-]{1,64}$/;
const absolute = /^(?:[A-Za-z]:[\\/]|\\\\|\/)/;
const valid = (request: WorkspaceRequest) =>
  safeRun.test(request.runId) && absolute.test(request.root) && absolute.test(request.path);

function inside(path: string, top: string): boolean {
  return path === top || path.startsWith(top + "/") || path.startsWith(top + "\\");
}

async function current(
  git: Worktrees,
  top: string,
  workspace: string,
  runId: string,
): Promise<Worktree | "occupied" | undefined> {
  const listed = await git.list(top);
  const here = listed.find((w) => w.path === workspace);
  if (listed.some((w) => w.branch === refOf(runId) && w.path !== workspace)) return "occupied";
  if (here && here.branch !== refOf(runId)) return "occupied";
  if (!here?.missing) return here;
  await git.remove(top, workspace);
  return undefined;
}

async function blocked(
  git: Worktrees,
  leases: Leases,
  top: string,
  held: Lease,
  find: () => Promise<Worktree | undefined>,
): Promise<boolean> {
  try {
    return !(await git.create(top, held.workspace, branchOf(held.runId), held.expectedParent));
  } catch (error) {
    const found = await find();
    if (found && found.branch !== refOf(held.runId)) return true;
    if (!found) await leases.release(held);
    throw error;
  }
}

export async function prepareWorkspace(
  git: Worktrees,
  leases: Leases,
  request: WorkspaceRequest,
): Promise<Prepared> {
  if (!valid(request)) return { ok: false, reason: "invalid" };
  const { top, key } = await git.inspect(request.root);
  const workspace = await git.canonical(request.path);
  if (inside(workspace, top)) return { ok: false, reason: "inside-project" };
  const { runId, leaseToken } = request;
  const expectedParent = await git.commitId(top, request.base);
  const lease = { repositoryKey: key, workspace, runId, leaseToken, expectedParent };
  const held = await leases.claim(lease);
  if (held.runId !== lease.runId || held.leaseToken !== lease.leaseToken)
    return { ok: false, reason: "held" };
  if (held.expectedParent !== lease.expectedParent) return { ok: false, reason: "moved" };
  const find = async () => (await git.list(top)).find((w) => w.path === workspace);
  const abandon = async (reason: "occupied") => {
    await leases.release(held);
    return { ok: false, reason } as const;
  };
  const existing = await current(git, top, workspace, runId);
  if (existing === "occupied") return abandon("occupied");
  if (!existing && (await blocked(git, leases, top, held, find))) return abandon("occupied");
  const opened = await find();
  if (!opened || opened.branch !== refOf(lease.runId)) return abandon("occupied");
  if (opened.head !== lease.expectedParent) return { ok: false, reason: "moved" };
  return { ok: true, lease: held, adopted: !!existing };
}

export async function releaseWorkspace(
  git: Worktrees,
  leases: Leases,
  request: WorkspaceRequest,
): Promise<"released" | "absent" | "held" | "dirty" | "invalid"> {
  if (!valid(request)) return "invalid";
  const { top, key } = await git.inspect(request.root);
  const held = await leases.holder(key, await git.canonical(request.path));
  if (!held) return "absent";
  if (held.runId !== request.runId || held.leaseToken !== request.leaseToken) return "held";
  const ours = (await git.list(top)).find(
    (w) => w.path === held.workspace && w.branch === refOf(held.runId),
  );
  if (ours) {
    if (!(await git.clean(ours.path))) return "dirty";
    await git.remove(top, ours.path);
  }
  return (await leases.release(held)) ? "released" : "held";
}
