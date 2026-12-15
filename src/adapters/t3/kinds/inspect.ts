import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import { consult, type Handler, type Produced, approved } from "./common.ts";

type Finding = { id: string; title: string; evidence: string; location: string };

export function* inspect(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const value = (yield* consult(ctx, node, {
    task: "Review the change from base to head with git diff and git show. This is read-only: do not modify files, branches or commits. Give each finding a stable ID such as R1. Reuse the ID of a prior finding that is still unresolved, and number new ones after the highest prior ID.",
    returns: reportSchemas(rt).review,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ["Base commit", run.base],
      ["Head commit", run.head],
      ["Prior findings", JSON.stringify(memo.reports[node] ?? "")],
    ],
  })) as { head: string; findings: Finding[] };
  const ids = value.findings.map((finding) => finding.id);
  if (new Set(ids).size !== ids.length) return { hold: "duplicate finding IDs", retry: true };
  memo.reports[node] = value;
  return { node, outcome: "reviewed", head: value.head, issues: ids };
}
