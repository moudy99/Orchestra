import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  consult,
  headInput,
  label,
  resolved,
  runBranch,
  type Handler,
  type Produced,
  approved,
} from "./common.ts";

function* moved(ctx: Parameters<Handler>[0], name: string): Flow<string> {
  const { run } = ctx;
  if (!run.base) return "";
  if (run.commits.length) {
    const tip = yield* resolved(ctx, name + "-tip", "refs/heads/" + runBranch(ctx));
    return tip === run.head ? "" : "branch " + runBranch(ctx) + " moved after it was tested";
  }
  const tip = yield* resolved(ctx, name + "-tip", "HEAD");
  return tip === run.base ? "" : "the project moved after it was read";
}

export function* summarize(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const hold = yield* moved(ctx, label(ctx, node));
  if (hold) return { hold };
  const value = (yield* consult(ctx, node, {
    task: "Write the final report for the user in Markdown. Report the head commit it describes as head. Read-only: do not change files.",
    returns: reportSchemas(rt).final,
    inputs: [
      ["Request", memo.request],
      ["Approved requirements", approved(ctx)],
      run.base
        ? [
            "Branch and commits",
            JSON.stringify({ branch: memo.branch, base: run.base, head: run.head }),
          ]
        : headInput(ctx, "Branch and commits"),
      ["Review and bug decisions", memo.history.join("\n")],
      ["Correction rounds", JSON.stringify({ fixes: run.fixes, counters: run.counters })],
    ],
  })) as { head: string; report: string };
  memo.reports[node] = value;
  return { node, outcome: "published", head: value.head };
}
