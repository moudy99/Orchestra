import { splitGroup, type TestGroup } from "../domain/test-group.ts";
import type { Intent } from "./ports/journal.ts";
import { requestTesting, type Admission, type ReviewDeps } from "./review-revision.ts";

export type Journey = Readonly<{
  runId: string;
  snapshotId: string;
  members: readonly string[];
  commitChain: readonly string[];
  groupIds: readonly string[];
  finalRequest: string | null;
}>;
export type JourneyTransaction = {
  journey(projectId: string, runId: string): Journey | undefined;
  save(projectId: string, journey: Journey): void;
  group(projectId: string, groupId: string): TestGroup | undefined;
  saveGroup(projectId: string, group: TestGroup): void;
  enqueue(projectId: string, intent: Intent): void;
};
export type JourneyDeps = Readonly<{
  transact: <T>(work: (tx: JourneyTransaction) => Promise<T>) => Promise<T>;
}>;
export type Visit =
  | Readonly<{ kind: "opened" | "replay"; group: TestGroup }>
  | Extract<Admission, Readonly<{ kind: "held" | "not-found" }>>;

export function startJourney(
  deps: JourneyDeps,
  projectId: string,
  start: Readonly<{ runId: string; snapshotId: string; members: readonly string[]; head: string }>,
): Promise<Journey | undefined> {
  return deps.transact(async (tx) => {
    const prior = tx.journey(projectId, start.runId);
    if (prior) return prior.snapshotId === start.snapshotId ? prior : undefined;
    const members = [...new Set(start.members)];
    if (!members.length || members.length !== start.members.length) return undefined;
    const { head, ...rest } = start;
    const journey = { ...rest, members, commitChain: [head], groupIds: [], finalRequest: null };
    tx.save(projectId, journey);
    return journey;
  });
}

export function recordHead(
  deps: JourneyDeps,
  projectId: string,
  runId: string,
  head: string,
): Promise<boolean> {
  return deps.transact(async (tx) => {
    const journey = tx.journey(projectId, runId);
    if (!journey || journey.finalRequest !== null) return false;
    if (journey.commitChain.at(-1) === head) return true;
    if (journey.commitChain.includes(head)) return false;
    tx.save(projectId, { ...journey, commitChain: [...journey.commitChain, head] });
    return true;
  });
}

export async function openVisit(
  deps: Readonly<{ journeys: JourneyDeps; reviews: ReviewDeps }>,
  projectId: string,
  runId: string,
  visitId: string,
): Promise<Visit | Readonly<{ kind: "not-found" }>> {
  const head = await deps.journeys.transact(async (tx) =>
    tx.journey(projectId, runId)?.commitChain.at(-1),
  );
  if (!head) return { kind: "not-found" };
  const admission = await requestTesting(deps.reviews, projectId, runId, head);
  if (admission.kind === "held" || admission.kind === "not-found") return admission;
  return deps.journeys.transact(async (tx): Promise<Visit | Readonly<{ kind: "not-found" }>> => {
    const journey = tx.journey(projectId, runId);
    if (!journey) return { kind: "not-found" };
    if (journey.commitChain.at(-1) !== head)
      return { kind: "held", reason: "stale-head", ids: [head] };
    const groupId = runId + ":" + visitId;
    const prior = tx.group(projectId, groupId);
    if (prior) return { kind: "replay", group: prior };
    const tested = journey.groupIds.some((id) => tx.group(projectId, id)?.reviewedHead === head);
    if (tested) return { kind: "held", reason: "stale-head", ids: [head] };
    const attempts = Object.fromEntries(journey.members.map((m) => [m, visitId + ":" + m]));
    const group = splitGroup(groupId, visitId, head, attempts);
    if (!group) return { kind: "not-found" };
    tx.saveGroup(projectId, group);
    tx.save(projectId, { ...journey, groupIds: [...journey.groupIds, groupId] });
    for (const member of journey.members)
      tx.enqueue(projectId, { id: "dispatch:" + groupId + ":" + member, kind: "test" });
    return { kind: "opened", group };
  });
}
