import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  acceptedIssues,
  consult,
  headInput,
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

const folderRule =
  'The project folder is not under Git. Work directly in its files. Do not create a repository, a branch or a commit, whatever your other instructions say. Report head as the text "none" and branch as the text "none", and name every file you created, changed or deleted in your summary.';

export function* change(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, payload, run, rt } = ctx;
  const name = label(ctx, node);
  const branch = run.base ? runBranch(ctx) : "";
  memo.branch = branch;
  const workspace = payload.baseRef
    ? { workspace: { type: "worktree", baseRef: payload.baseRef } }
    : undefined;
  const value = (yield* consult(ctx, node, {
    task:
      "Implement the plan with tests. Start at the named files and symbols, verify them locally and expand the search only for gaps. In your summary map changed paths to acceptance criteria, verification commands and remaining risks for reviewers and testers. " +
      (run.base ? branchRule(branch) : folderRule),
    keep: true,
    workspace,
    returns: reportSchemas(rt).implementation,
    inputs: [
      ["Approved requirements", approved(ctx)],
      headInput(ctx, "Previous head commit"),
      ["Accepted issues to correct", acceptedIssues(ctx)],
    ],
  })) as { head: string; branch: string; summary: string };
  const correcting = run.pending.length > 0;
  if (!run.base) {
    const earlier = memo.reports[node]?.summary;
    const summary = typeof earlier === "string" ? earlier + "\n\n" + value.summary : value.summary;
    memo.reports[node] = { ...value, summary };
    if (correcting) memo.corrections += 1;
    return { node, outcome: "committed" };
  }
  if (value.branch !== branch)
    return { hold: "the implementer did not work on branch " + branch, retry: true };
  const tip = yield* verified(ctx, name, branch, value.head);
  if (typeof tip !== "string") return tip;
  memo.reports[node] = value;
  if (correcting) memo.corrections += 1;
  return { node, outcome: "committed", head: tip };
}
