import type { Flow } from "../runtime.ts";
import { reportSchemas } from "../reports.ts";
import {
  changeSummary,
  consult,
  headInput,
  type Handler,
  type Produced,
  approved,
} from "./common.ts";

type Finding = { id: string; title: string; evidence: string; location: string };

const rules =
  " This is read-only: do not modify files, branches or commits. Give each finding a stable ID such as R1. Reuse the ID of a prior finding that is still unresolved, and number new ones after the highest prior ID.";

export function* inspect(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const value = (yield* consult(ctx, node, {
    task: run.base
      ? "Review the change from base to head with git diff and git show." + rules
      : "Review the change by reading the files the implementer names, as they are now in the project folder." +
        rules,
    returns: reportSchemas(rt).review,
    inputs: [
      ["Approved requirements", approved(ctx)],
      ...(run.base
        ? ([["Base commit", run.base]] as const)
        : ([["What the implementer reports changing", changeSummary(ctx)]] as const)),
      headInput(ctx),
      ["Prior findings", JSON.stringify(memo.reports[node] ?? "")],
    ],
  })) as { head: string; findings: Finding[] };
  const found = value.findings.map((finding) => finding.id);
  if (new Set(found).size !== found.length) return { hold: "duplicate finding IDs", retry: true };
  memo.reports[node] = value;
  return { node, outcome: "reviewed", head: value.head, issues: found };
}
