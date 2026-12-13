import type { Delivery } from "../domain/correlation.ts";
import type { Report } from "../domain/evidence.ts";
import type { Staged } from "../domain/settlement.ts";
import { settleResult, type Settled, type SettleDeps } from "./run.ts";

export type ReceiveDeps = SettleDeps &
  Readonly<{
    stage: (projectId: string, report: Report) => Promise<Staged>;
  }>;

export async function receiveResult(
  deps: ReceiveDeps,
  projectId: string,
  delivery: Delivery,
): Promise<Settled> {
  let staged: Staged | undefined;
  if (delivery.report.ok) {
    try {
      staged = await deps.stage(projectId, delivery.report.report);
    } catch {
      staged = { ok: false, reason: "stage-failed" };
    }
  }
  return settleResult(deps, projectId, delivery, staged);
}
