import {
  checkChange,
  type ChangedPath,
  type ChangePolicy,
  type ChangeProblem,
  type CheckRun,
} from "../domain/change.ts";
import type { Lease, Leases } from "./prepare-workspace.ts";

export type Head = Readonly<{ sha: string; tree: string; parents: readonly string[] }>;
export type Commits = {
  head(workspace: string): Promise<Head>;
  staged(workspace: string): Promise<Readonly<{ tree: string; paths: readonly ChangedPath[] }>>;
  commit(workspace: string, message: string): Promise<void>;
};
export type WriteIntent = Readonly<{
  operationKey: string;
  leaseToken: string;
  parentSha: string;
  proposedTree: string;
  paths: readonly string[];
  checkEvidence: readonly CheckRun[];
  newHead?: string;
}>;
export type WriteLog = {
  // Atomically keep or record the intent for one operation key.
  record(intent: WriteIntent): Promise<WriteIntent>;
  find(operationKey: string): Promise<WriteIntent | undefined>;
  finish(operationKey: string, newHead: string): Promise<void>;
};
export type WriteDeps = Readonly<{ commits: Commits; leases: Leases; log: WriteLog }>;
export type WriteRequest = Readonly<{
  lease: Lease;
  operationKey: string;
  message: string;
  checks: readonly CheckRun[];
  policy: ChangePolicy;
}>;
type Refusal = "invalid" | "held" | "moved" | "key-conflict" | "commit-failed" | "paused";
export type Written =
  | Readonly<{ ok: true; head: string; adopted: boolean }>
  | ChangeProblem
  | Readonly<{ ok: false; reason: Refusal }>;

const validKey = /^[A-Za-z0-9_:/-]{1,128}$/;
const refuse = (reason: Refusal) => ({ ok: false, reason }) as const;

async function holds(leases: Leases, lease: Lease): Promise<boolean> {
  const held = await leases.holder(lease.repositoryKey, lease.workspace);
  return held?.runId === lease.runId && held.leaseToken === lease.leaseToken;
}

async function propose(commits: Commits, request: WriteRequest): Promise<WriteIntent | Written> {
  const { lease } = request;
  const head = await commits.head(lease.workspace);
  if (head.sha !== lease.expectedParent) return refuse("moved");
  const staged = await commits.staged(lease.workspace);
  const change = { parentTree: head.tree, proposedTree: staged.tree, paths: staged.paths };
  const checked = checkChange({ ...change, checks: request.checks }, request.policy);
  if (!checked.ok) return checked;
  return {
    operationKey: request.operationKey,
    leaseToken: lease.leaseToken,
    parentSha: head.sha,
    proposedTree: staged.tree,
    paths: staged.paths.map((changed) => changed.path),
    checkEvidence: request.checks,
  };
}

async function settle(
  log: WriteLog,
  intent: WriteIntent,
  head: Head,
  adopted: boolean,
): Promise<Written> {
  const [parent, ...others] = head.parents;
  if (parent !== intent.parentSha || others.length || head.tree !== intent.proposedTree)
    return refuse("paused");
  await log.finish(intent.operationKey, head.sha);
  return { ok: true, head: head.sha, adopted };
}

async function resume(
  deps: WriteDeps,
  request: WriteRequest,
  intent: WriteIntent,
  known: boolean,
): Promise<Written> {
  const { commits, log } = deps;
  const { workspace } = request.lease;
  if (intent.leaseToken !== request.lease.leaseToken) return refuse("held");
  if (intent.newHead) return { ok: true, head: intent.newHead, adopted: true };
  const head = await commits.head(workspace);
  if (head.sha !== intent.parentSha) return settle(log, intent, head, known);
  if ((await commits.staged(workspace)).tree !== intent.proposedTree) return refuse("paused");
  if (!(await holds(deps.leases, request.lease))) return refuse("held");
  const failed = await commits.commit(workspace, request.message.trim()).then(
    () => false,
    () => true,
  );
  const after = await commits.head(workspace);
  if (after.sha === intent.parentSha) return refuse(failed ? "commit-failed" : "paused");
  return settle(log, intent, after, false);
}

export async function writeChange(deps: WriteDeps, request: WriteRequest): Promise<Written> {
  const message = request.message.trim();
  if (!validKey.test(request.operationKey) || !message || message.length > 500)
    return refuse("invalid");
  if (!(await holds(deps.leases, request.lease))) return refuse("held");
  const known = await deps.log.find(request.operationKey);
  if (known) return resume(deps, request, known, true);
  const intent = await propose(deps.commits, request);
  if (!("operationKey" in intent)) return intent;
  const kept = await deps.log.record(intent);
  const same =
    kept.leaseToken === intent.leaseToken &&
    kept.parentSha === intent.parentSha &&
    kept.proposedTree === intent.proposedTree;
  if (!same) return refuse("key-conflict");
  return resume(deps, request, kept, false);
}
