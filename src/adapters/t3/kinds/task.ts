import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import { consult, type Handler, type Produced } from "./common.ts";

export function* task(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const value = (yield* consult(ctx, node, {
    task: "Do the work this step asks for, read-only. Do not modify files, commit or push. Report done when nothing needs another pass, or fix with the findings that must be addressed before this step can pass.",
    returns: reportSchemas(rt).task,
    inputs: [
      ["Approved requirements", memo.requirements],
      ["Head commit", run.head],
    ],
  })) as { head?: string; outcome: "done" | "fix"; summary: string; findings: string[] };
  memo.reports[node] = value;
  if (value.outcome === "fix")
    return { node, outcome: "fix", head: run.head, issues: value.findings ?? [] };
  return { node, outcome: "done", head: run.head, issues: [] };
}
