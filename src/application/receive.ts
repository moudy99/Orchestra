import type { Delivery } from "../domain/correlation.ts";
import type { Report } from "../domain/evidence.ts";
import type { Staged } from "../domain/settlement.ts";
import {
  attribute,
  replaySettlement,
  type Attributed,
  settleResult,
  type Settled,
  type SettleDeps,
} from "./run.ts";

export type ReceiveDeps = SettleDeps &
  Readonly<{
    stage: (projectId: string, stageKey: string, report: Report) => Promise<Staged>;
  }>;

export async function receiveResult(
  deps: ReceiveDeps,
  projectId: string,
  delivery: Delivery,
): Promise<Settled> {
  const checked = await deps.transact(async (tx): Promise<Settled | Attributed> => {
    const prior = tx.settlement(projectId, delivery.sourceId, delivery.eventId);
    return prior ? replaySettlement(prior, delivery) : attribute(tx, projectId, delivery);
  });
  if ("kind" in checked) return checked;
  let staged: Staged;
  try {
    const stageKey = JSON.stringify([delivery.sourceId, delivery.eventId]);
    staged = await deps.stage(projectId, stageKey, checked.report);
  } catch {
    staged = { ok: false, reason: "stage-failed" };
  }
  return settleResult(deps, projectId, delivery, staged);
}
