import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  acceptedIssues,
  approved,
  changeSummary,
  consult,
  headInput,
  kindOf,
  roleOf,
  type Handler,
  type KindCtx,
  type Produced,
} from "./common.ts";

const recheck =
  " Earlier findings are listed below. Check that the commits since them resolve each one and break nothing else. Read other code only where those commits reach it.";

function fixedSince(ctx: KindCtx, node: string) {
  const { base, head, pending } = ctx.run;
  if (!base || !pending.length) return undefined;
  const reviewer = roleOf(ctx, node).id;
  const raised = Object.entries(ctx.memo.reports).find(
    ([gate, report]) =>
      kindOf(ctx, gate) === "task" &&
      roleOf(ctx, gate).id === reviewer &&
      report.outcome === "fix" &&
      JSON.stringify(report.findings) === JSON.stringify(pending),
  );
  const seen = raised?.[1].head;
  return typeof seen === "string" && seen !== head ? seen : undefined;
}

function sinceFindings(ctx: KindCtx, node: string): readonly (readonly [string, string])[] {
  if (!ctx.run.pending.length) return [];
  const earlier = fixedSince(ctx, node);
  return [
    ["Earlier findings to verify", acceptedIssues(ctx)],
    ...(earlier
      ? ([["Commits since the earlier findings", earlier + ".." + ctx.run.head]] as const)
      : []),
  ];
}

export function* task(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const value = (yield* consult(ctx, node, {
    task:
      "Do the work this step asks for, read-only. Do not modify files, commit or push. Report done when nothing needs another pass, or fix with the findings that must be addressed before this step can pass." +
      (fixedSince(ctx, node) ? recheck : ""),
    returns: reportSchemas(rt).task,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ...(run.base
        ? ([["Base commit", run.base]] as const)
        : ([["What the implementer reports changing", changeSummary(ctx)]] as const)),
      headInput(ctx),
      ...sinceFindings(ctx, node),
    ],
  })) as { head?: string; outcome: "done" | "fix"; summary: string; findings: string[] };
  memo.reports[node] = run.base ? { ...value, head: run.head } : value;
  const findings = value.findings ?? [];
  if (value.outcome === "fix" && !findings.length)
    return { hold: "the reviewer asked for a fix without findings", retry: true };
  memo.history.push(JSON.stringify({ gate: node, outcome: value.outcome, findings }));
  if (value.outcome === "fix") return { node, outcome: "fix", head: run.head, issues: findings };
  return { node, outcome: "done", head: run.head, issues: [] };
}
