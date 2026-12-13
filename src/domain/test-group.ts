export type TestOutcome = "passed" | "bugs" | "blocked";
export type Slot = Readonly<{ attemptId: string; cancelled: boolean }>;
export type AcceptedReport = Readonly<{
  assignmentId: string;
  attemptId: string;
  reportDigest: string;
  outcome: TestOutcome;
}>;
export type TestGroup = Readonly<{
  groupId: string;
  visitId: string;
  reviewedHead: string;
  requiredAssignments: readonly string[];
  slots: Readonly<Record<string, Slot>>;
  acceptedReports: readonly AcceptedReport[];
  joinKey: string | null;
}>;
export type Arrival = AcceptedReport & Readonly<{ head: string }>;
export type Joined =
  | Readonly<{ kind: "accepted"; group: TestGroup; joined: boolean }>
  | Readonly<{ kind: "duplicate"; group: TestGroup }>
  | Readonly<{
      kind: "refused";
      reason: "unknown-slot" | "cancelled" | "stale-attempt" | "stale-head" | "conflict";
    }>;
export type Retried =
  | Readonly<{ ok: true; group: TestGroup }>
  | Readonly<{ ok: false; reason: "unknown-slot" | "completed" | "cancelled" | "same-attempt" }>;

export function splitGroup(
  groupId: string,
  visitId: string,
  reviewedHead: string,
  attempts: Readonly<Record<string, string>>,
): TestGroup | undefined {
  const requiredAssignments = Object.keys(attempts);
  if (requiredAssignments.length === 0) return undefined;
  const slots = Object.fromEntries(
    requiredAssignments.map((id) => [id, { attemptId: attempts[id], cancelled: false }]),
  );
  return {
    groupId,
    visitId,
    reviewedHead,
    requiredAssignments,
    slots,
    acceptedReports: [],
    joinKey: null,
  };
}

export function outstanding(group: TestGroup): readonly string[] {
  const done = new Set(group.acceptedReports.map((r) => r.assignmentId));
  return group.requiredAssignments.filter((id) => !done.has(id));
}

export function verdict(group: TestGroup): TestOutcome | undefined {
  if (outstanding(group).length > 0) return undefined;
  const outcomes = group.acceptedReports.map((r) => r.outcome);
  if (outcomes.includes("blocked")) return "blocked";
  return outcomes.includes("bugs") ? "bugs" : "passed";
}

export function acceptReport(group: TestGroup, arrival: Arrival): Joined {
  const slot = Object.hasOwn(group.slots, arrival.assignmentId)
    ? group.slots[arrival.assignmentId]
    : undefined;
  if (!slot) return { kind: "refused", reason: "unknown-slot" };
  const prior = group.acceptedReports.find((r) => r.assignmentId === arrival.assignmentId);
  if (prior)
    return prior.attemptId === arrival.attemptId && prior.reportDigest === arrival.reportDigest
      ? { kind: "duplicate", group }
      : { kind: "refused", reason: "conflict" };
  if (slot.cancelled) return { kind: "refused", reason: "cancelled" };
  if (slot.attemptId !== arrival.attemptId) return { kind: "refused", reason: "stale-attempt" };
  if (arrival.head !== group.reviewedHead) return { kind: "refused", reason: "stale-head" };
  const { head, ...report } = arrival;
  const accepted = { ...group, acceptedReports: [...group.acceptedReports, report] };
  if (outstanding(accepted).length > 0 || group.joinKey !== null)
    return { kind: "accepted", group: accepted, joined: false };
  return {
    kind: "accepted",
    group: { ...accepted, joinKey: group.groupId + ":join" },
    joined: true,
  };
}

export function cancelSlot(group: TestGroup, assignmentId: string): TestGroup {
  const slot = Object.hasOwn(group.slots, assignmentId) ? group.slots[assignmentId] : undefined;
  if (!slot || !outstanding(group).includes(assignmentId)) return group;
  return { ...group, slots: { ...group.slots, [assignmentId]: { ...slot, cancelled: true } } };
}

export function retrySlot(
  group: TestGroup,
  assignmentId: string,
  attemptId: string,
  reopen = false,
): Retried {
  const slot = Object.hasOwn(group.slots, assignmentId) ? group.slots[assignmentId] : undefined;
  if (!slot) return { ok: false, reason: "unknown-slot" };
  if (!outstanding(group).includes(assignmentId)) return { ok: false, reason: "completed" };
  if (slot.cancelled && !reopen) return { ok: false, reason: "cancelled" };
  if (slot.attemptId === attemptId) return { ok: false, reason: "same-attempt" };
  const slots = { ...group.slots, [assignmentId]: { attemptId, cancelled: false } };
  return { ok: true, group: { ...group, slots } };
}
