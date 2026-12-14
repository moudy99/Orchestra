export type Worktree = Readonly<{ path: string; head: string; branch: string }>;
export type Worktrees = {
  inspect(root: string): Promise<Readonly<{ top: string; key: string }>>;
  canonical(path: string): Promise<string>;
  commitId(root: string, revision: string): Promise<string>;
  list(top: string): Promise<readonly Worktree[]>;
  create(top: string, path: string, branch: string, base: string): Promise<void>;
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

function inside(path: string, top: string): boolean {
  const lower = (value: string) => value.toLowerCase().replaceAll("\\", "/");
  return lower(path) === lower(top) || lower(path).startsWith(lower(top) + "/");
}

async function located(git: Worktrees, request: WorkspaceRequest) {
  const { top, key } = await git.inspect(request.root);
  const workspace = await git.canonical(request.path);
  const parent = await git.commitId(top, request.base);
  return {
    top,
    workspace,
    lease: { ...request, repositoryKey: key, workspace, expectedParent: parent },
  };
}

async function create(
  git: Worktrees,
  leases: Leases,
  top: string,
  held: Lease,
  find: () => Promise<Worktree | undefined>,
): Promise<boolean> {
  try {
    await git.create(top, held.workspace, branchOf(held.runId), held.expectedParent);
    return false;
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
  if (!safeRun.test(request.runId)) return { ok: false, reason: "invalid" };
  const { top, workspace, lease } = await located(git, request);
  if (inside(workspace, top)) return { ok: false, reason: "inside-project" };
  const { root: _root, path: _path, base: _base, ...wanted } = lease;
  const held = await leases.claim(wanted);
  if (held.runId !== lease.runId || held.leaseToken !== lease.leaseToken)
    return { ok: false, reason: "held" };
  if (held.expectedParent !== lease.expectedParent) return { ok: false, reason: "moved" };
  const find = async () => (await git.list(top)).find((w) => w.path === workspace);
  const abandon = async (reason: "occupied") => {
    await leases.release(held);
    return { ok: false, reason } as const;
  };
  const existing = await find();
  if (existing && existing.branch !== refOf(lease.runId)) return abandon("occupied");
  if (!existing && (await create(git, leases, top, held, find))) return abandon("occupied");
  const opened = await find();
  if (!opened || opened.branch !== refOf(lease.runId)) return abandon("occupied");
  if (opened.head !== lease.expectedParent) return { ok: false, reason: "moved" };
  return { ok: true, lease: held, adopted: !!existing };
}

export async function releaseWorkspace(
  git: Worktrees,
  leases: Leases,
  request: WorkspaceRequest,
): Promise<"released" | "held" | "dirty"> {
  const { top, lease } = await located(git, request);
  const held = await leases.holder(lease.repositoryKey, lease.workspace);
  if (held?.runId !== lease.runId || held.leaseToken !== lease.leaseToken) return "held";
  const ours = (await git.list(top)).find(
    (w) => w.path === held.workspace && w.branch === refOf(held.runId),
  );
  if (ours) {
    if (!(await git.clean(ours.path))) return "dirty";
    await git.remove(top, ours.path);
  }
  return (await leases.release(held)) ? "released" : "held";
}
