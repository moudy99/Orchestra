import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  consult,
  label,
  resolved,
  runBranch,
  type Handler,
  type Produced,
  approved,
} from "./common.ts";

export function* summarize(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const name = label(ctx, node);
  if (run.commits.length) {
    const tip = yield* resolved(ctx, name + "-tip", "refs/heads/" + runBranch(ctx));
    if (tip !== run.head)
      return { hold: "branch " + runBranch(ctx) + " moved after it was tested" };
  } else {
    const tip = yield* resolved(ctx, name + "-tip", "HEAD");
    if (tip !== run.base) return { hold: "the project moved after it was read" };
  }
  const value = (yield* consult(ctx, node, {
    task: "Write the final report for the user in Markdown. Report the head commit it describes as head. Read-only: do not change files.",
    returns: reportSchemas(rt).final,
    inputs: [
      ["Request", memo.request],
      ["Approved requirements", approved(ctx)],
      [
        "Branch and commits",
        JSON.stringify({ branch: memo.branch, base: run.base, head: run.head }),
      ],
      ["Review and bug decisions", memo.history.join("\n")],
      ["Correction rounds", JSON.stringify({ fixes: run.fixes, counters: run.counters })],
    ],
  })) as { head: string; report: string };
  memo.reports[node] = value;
  return { node, outcome: "published", head: value.head };
}
