import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  acceptedIssues,
  approved,
  changeSummary,
  consult,
  headInput,
  type Handler,
  type Produced,
} from "./common.ts";

export function* task(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const value = (yield* consult(ctx, node, {
    task: "Do the work this step asks for, read-only. Do not modify files, commit or push. Report done when nothing needs another pass, or fix with the findings that must be addressed before this step can pass.",
    returns: reportSchemas(rt).task,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ...(run.base
        ? ([["Base commit", run.base]] as const)
        : ([["What the implementer reports changing", changeSummary(ctx)]] as const)),
      headInput(ctx),
      ...(run.pending.length
        ? ([["Earlier findings to verify", acceptedIssues(ctx)]] as const)
        : []),
    ],
  })) as { head?: string; outcome: "done" | "fix"; summary: string; findings: string[] };
  memo.reports[node] = value;
  const findings = value.findings ?? [];
  if (value.outcome === "fix" && !findings.length)
    return { hold: "the reviewer asked for a fix without findings", retry: true };
  memo.history.push(JSON.stringify({ gate: node, outcome: value.outcome, findings }));
  if (value.outcome === "fix") return { node, outcome: "fix", head: run.head, issues: findings };
  return { node, outcome: "done", head: run.head, issues: [] };
}
