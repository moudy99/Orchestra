import {
  acceptedIssues,
  consult,
  discoveryInputs,
  headInput,
  type Handler,
  type Produced,
  approved,
} from "./common.ts";
import { reportSchemas } from "../reports.ts";
import type { Flow } from "../runtime.ts";

export function* design(ctx: Parameters<Handler>[0], node: string): Flow<Produced> {
  const { memo, run, rt } = ctx;
  const correcting = run.pending.length > 0;
  const value = (yield* consult(ctx, node, {
    task:
      (correcting
        ? "Plan a correction for exactly the accepted issue IDs."
        : "Plan the implementation of the approved requirements.") +
      " Plan directly from the handoff when it covers the request. Avoid broad searches. Include exact files, symbols and focused tests so the implementer can go straight to the change. Do not change files.",
    keep: true,
    returns: reportSchemas(rt).plan,
    inputs: [
      ["Approved requirements", approved(ctx)],
      headInput(ctx, "Current commit"),
      ...discoveryInputs(ctx),
      ["Accepted issues to correct", acceptedIssues(ctx)],
    ],
  })) as { plan: string };
  memo.reports[node] = value;
  return { node, outcome: "ready" };
}
