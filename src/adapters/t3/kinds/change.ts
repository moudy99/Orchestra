import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  consult,
  label,
  runBranch,
  verified,
  type Handler,
  type Produced,
  approved,
} from "./common.ts";

const branchRule = (branch: string) =>
  "Work only on the git branch " +
  branch +
  ". Create it from the current commit if it does not exist. If the branch already has commits from an earlier attempt, continue from them. If tracked files have uncommitted changes you did not make, change nothing and report that blocker. Commit your work with a clear message. Never push. Report the full SHA of your new commit as head, and the branch.";

export function* change(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, payload, run, rt } = ctx;
  const name = label(ctx, node);
  const branch = runBranch(ctx);
  memo.branch = branch;
  const workspace = payload.baseRef
    ? { workspace: { type: "worktree", baseRef: payload.baseRef } }
    : undefined;
  const value = (yield* consult(ctx, node, {
    task: "Implement the plan with tests. " + branchRule(branch),
    keep: true,
    workspace,
    returns: reportSchemas(rt).implementation,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Previous head commit", run.head || run.base],
      ["Accepted issues to correct", run.pending.join(", ")],
    ],
  })) as { head: string; branch: string; summary: string };
  if (value.branch !== branch)
    return { hold: "the implementer did not work on branch " + branch, retry: true };
  const tip = yield* verified(ctx, name, branch, value.head);
  if (typeof tip !== "string") return tip;
  memo.branch = branch;
  memo.reports[node] = value;
  return { node, outcome: "committed", head: tip };
}
