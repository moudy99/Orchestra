import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import { consult, headInput, type Handler, type Produced, approved } from "./common.ts";

export function* score(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt, revision } = ctx;
  if (!run.pending.length) return { node, outcome: "pass", head: run.head, issues: [] };
  const above = revision.nodes[node].settings?.fixAbove ?? 5;
  const value = (yield* consult(ctx, node, {
    task:
      "Score every review finding from 0 to 10 for how necessary a fix is before release. A score above " +
      above +
      " sends the finding back for correction. Decide every ID exactly once and give your reason. Read-only.",
    keep: true,
    returns: reportSchemas(rt).scores,
    inputs: [
      ["Approved requirements", approved(ctx)],
      headInput(ctx),
      ["Findings to score", JSON.stringify(run.pending)],
      ["Earlier decisions", memo.history.join("\n")],
    ],
  })) as { head: string; decisions: { id: string; score: number; reason: string }[] };
  const invalid = value.decisions.some(
    (d) => !Number.isFinite(d.score) || d.score < 0 || d.score > 10,
  );
  if (invalid) return { hold: "score out of range", retry: true };
  memo.history.push(...value.decisions.map((d) => JSON.stringify({ gate: "review", ...d })));
  memo.reports[node] = value;
  const fixing = value.decisions.filter((d) => d.score > above).map((d) => d.id);
  if (!fixing.length) return { node, outcome: "pass", head: value.head, issues: [] };
  return { node, outcome: "fix", head: value.head, issues: fixing };
}
