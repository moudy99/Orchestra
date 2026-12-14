import { outstanding, type TestGroup } from "../domain/test-group.ts";
import { recordDefects, type DefectBatch, type DefectDeps } from "./record-defects.ts";
import { requestCorrection, type CorrectionDeps } from "./request-correction.ts";
import type { JourneyDeps } from "./test-revision.ts";

export type FullTeamDeps = Readonly<{
  journeys: JourneyDeps;
  defects: DefectDeps;
  corrections: CorrectionDeps;
}>;
type Hold =
  "missing-reports" | "unresolved" | "stale-head" | "limit" | "conflict" | "invalid" | "not-found";
export type Settled =
  | Readonly<{ kind: "correct"; head: string; canonicalIds: readonly string[]; replay: boolean }>
  | Readonly<{ kind: "finalize"; head: string; replay: boolean }>
  | Readonly<{ kind: "held"; reason: Hold; ids: readonly string[] }>;

const hold = (reason: Hold, ids: readonly string[] = []): Settled => ({
  kind: "held",
  reason,
  ids,
});

async function correct(
  deps: FullTeamDeps,
  projectId: string,
  runId: string,
  group: TestGroup,
  ids: readonly string[],
): Promise<Settled> {
  const head = group.reviewedHead;
  const roundId = "qa:" + group.groupId;
  const request = { runId, roundId, sourceGate: "qa" as const, head, ids };
  const asked = await requestCorrection(deps.corrections, projectId, request);
  if (asked.kind === "charged" || asked.kind === "replay") {
    const { canonicalIds } = asked.correction;
    return { kind: "correct", head, canonicalIds, replay: asked.kind === "replay" };
  }
  if (asked.kind === "paused") {
    const { issueId, limit } = asked.pause.exhausted;
    return hold("limit", [issueId ?? limit]);
  }
  if (asked.kind === "held") return hold("unresolved", asked.unresolved);
  return hold(asked.kind);
}

function finalize(
  journeys: JourneyDeps,
  projectId: string,
  runId: string,
  head: string,
): Promise<Settled> {
  return journeys.transact(async (tx): Promise<Settled> => {
    const journey = tx.journey(projectId, runId);
    if (!journey) return hold("not-found");
    if (journey.finalRequest === head) return { kind: "finalize", head, replay: true };
    if (journey.finalRequest !== null || journey.commitChain.at(-1) !== head)
      return hold("stale-head", [head]);
    tx.save(projectId, { ...journey, finalRequest: head });
    tx.enqueue(projectId, { id: "finalize:" + head, kind: "finalize" });
    return { kind: "finalize", head, replay: false };
  });
}

export async function settleVisit(
  deps: FullTeamDeps,
  projectId: string,
  runId: string,
  groupId: string,
  batch: DefectBatch,
): Promise<Settled> {
  const group = await deps.journeys.transact(async (tx) => {
    const journey = tx.journey(projectId, runId);
    return journey?.groupIds.includes(groupId) ? tx.group(projectId, groupId) : undefined;
  });
  if (!group) return hold("not-found");
  if (group.joinKey === null) return hold("missing-reports", outstanding(group));
  const recorded = await recordDefects(deps.defects, projectId, groupId, batch);
  if (recorded.kind === "blocked")
    return hold(
      "unresolved",
      recorded.unresolved.flatMap((u) => u.ids),
    );
  if (recorded.kind !== "routed" && recorded.kind !== "already-recorded") return hold("not-found");
  const required = recorded.rechecks.map((r) => r.canonicalId);
  if (required.length) return correct(deps, projectId, runId, group, required);
  return finalize(deps.journeys, projectId, runId, group.reviewedHead);
}
