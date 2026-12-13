import type {
  Change,
  Journal,
  JournalEvent,
  RunState,
  TransitionReceipt,
  Intent,
} from "./ports/journal.ts";
import { classifyResult, type ClassifyTransaction } from "./classify-result.ts";
import type { Operation } from "./ports/dispatch.ts";
import type { Delivery, Subject, Verdict as Verdict9 } from "../domain/correlation.ts";
import type { Report } from "../domain/evidence.ts";
import { evaluateSettlement, type Staged, type Verdict } from "../domain/settlement.ts";

export type Transition = Readonly<{
  runId: string;
  expectedVersion: number;
  requestKey: string;
  digest: string;
  changes: readonly Change[];
}>;
export type TransitionResult =
  | Readonly<{ ok: true; version: number; sequence: number; replayed: boolean }>
  | Readonly<{ ok: false; reason: "not-found" | "version-conflict" | "key-conflict" | "invalid" }>;

export function genesis(projectId: string, runId: string): RunState {
  return {
    runId,
    projectId,
    version: 0,
    sequence: 0,
    cursor: "",
    counters: {},
    question: null,
    pending: [],
  };
}

export function fold(state: RunState, events: readonly JournalEvent[]): RunState {
  let next = state;
  for (const event of events) {
    const change = event.change;
    next = { ...next, sequence: event.sequence };
    if (change.type === "started") next = { ...next, cursor: change.cursor };
    if (change.type === "asked") next = { ...next, question: change.question };
    if (change.type === "answered") next = { ...next, question: null };
    if (change.type === "advanced")
      next = { ...next, cursor: change.to, pending: [...next.pending, ...change.intents] };
    if (change.type === "counted")
      next = {
        ...next,
        counters: { ...next.counters, [change.counter]: (next.counters[change.counter] ?? 0) + 1 },
      };
    if (change.type === "settled")
      next = { ...next, pending: next.pending.filter((i) => i.id !== change.intentId) };
  }
  return next;
}

export function prepare(
  state: RunState,
  changes: readonly Change[],
): Readonly<{ next: RunState; events: readonly JournalEvent[] }> {
  const events: JournalEvent[] = [];
  let cursor = state.cursor;
  for (const [index, change] of changes.entries()) {
    events.push({ runId: state.runId, sequence: state.sequence + index + 1, from: cursor, change });
    cursor = fold({ ...state, cursor }, [events[index]]).cursor;
  }
  return { next: { ...fold(state, events), version: state.version + 1 }, events };
}

export async function applyTransition(
  journal: Journal,
  ctx: Readonly<{ projectId: string; actorId: string }>,
  transition: Transition,
): Promise<TransitionResult> {
  const { runId, expectedVersion, requestKey, digest, changes } = transition;
  if (
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0 ||
    changes.length === 0 ||
    ![runId, requestKey, digest].every(filled) ||
    !changes.every(validChange)
  )
    return { ok: false, reason: "invalid" };
  const replay = async (): Promise<TransitionResult | undefined> => {
    const prior = await journal.receipt(ctx.projectId, ctx.actorId, requestKey);
    if (!prior) return undefined;
    if (prior.digest !== digest || prior.runId !== runId)
      return { ok: false, reason: "key-conflict" };
    return { ok: true, version: prior.version, sequence: prior.sequence, replayed: true };
  };
  const conflict = async (): Promise<TransitionResult> =>
    (await replay()) ?? { ok: false, reason: "version-conflict" };
  const prior = await replay();
  if (prior) return prior;
  const state = await journal.read(ctx.projectId, runId);
  if (!state) return { ok: false, reason: "not-found" };
  if (state.version !== expectedVersion) return conflict();
  const { next, events } = prepare(state, changes);
  const receipt: TransitionReceipt = {
    ...ctx,
    requestKey,
    digest,
    runId,
    version: next.version,
    sequence: next.sequence,
  };
  const outcome = await journal.commit(expectedVersion, next, events, receipt);
  if (outcome === "version-conflict") return conflict();
  return { ok: true, version: next.version, sequence: next.sequence, replayed: false };
}

function filled(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function validChange(change: Change): boolean {
  switch (change?.type) {
    case "started":
      return filled(change.cursor);
    case "asked":
      return filled(change.question);
    case "answered":
      return true;
    case "advanced":
      return (
        filled(change.to) &&
        Array.isArray(change.intents) &&
        change.intents.every((i) => filled(i?.id) && filled(i?.kind))
      );
    case "counted":
      return filled(change.counter);
    case "settled":
      return filled(change.intentId);
    default:
      return false;
  }
}

export type Settlement = Readonly<{
  projectId: string;
  runId: string;
  operationKey: string;
  attemptId: string;
  sourceId: string;
  sourceEventId: string;
  eventDigest: string;
  expectedVersion: number;
  artifactIds: readonly string[];
  outcome: "settled";
}>;
export type QuarantineReason = Exclude<Verdict, { ok: true }>["reason"];
export type SettleTransaction = ClassifyTransaction & {
  settlement(projectId: string, sourceId: string, eventId: string): Settlement | undefined;
  state(projectId: string, runId: string): RunState | undefined;
  operation(projectId: string, runId: string, attemptId: string): Operation | undefined;
  barrierOpen(projectId: string, runId: string): boolean;
  head(projectId: string, runId: string): string | undefined;
  commit(
    change: Readonly<{
      settlement: Settlement;
      state: RunState;
      events: readonly JournalEvent[];
      operation: Operation;
      artifactId: string;
    }>,
  ): void;
};
export type SettleDeps = Readonly<{
  transact: <T>(work: (tx: SettleTransaction) => Promise<T>) => Promise<T>;
  route: (
    cursor: string,
    kind: string,
  ) => Readonly<{ to: string; intents: readonly Intent[] }> | undefined;
}>;
export type Settled =
  | Readonly<{ kind: "settled"; settlement: Settlement; replayed: boolean }>
  | Readonly<{ kind: "quarantined"; reason: QuarantineReason }>
  | Readonly<{ kind: "refused"; status: Verdict9["status"]; disposition: Verdict9["disposition"] }>
  | Readonly<{ kind: "conflict" }>;

export type Attributed = Readonly<{ subject: Subject; report: Report }>;

export function attribute(
  tx: ClassifyTransaction,
  projectId: string,
  delivery: Delivery,
): Attributed | Settled {
  const classified = classifyResult(tx, projectId, delivery);
  const usable =
    (classified.status === "new" || classified.status === "duplicate") &&
    classified.disposition.kind === "current" &&
    delivery.report.ok;
  if (!usable || classified.disposition.kind !== "current" || !delivery.report.ok)
    return { kind: "refused", status: classified.status, disposition: classified.disposition };
  return { subject: classified.disposition.subject, report: delivery.report.report };
}

export function replaySettlement(prior: Settlement, delivery: Delivery): Settled {
  return prior.eventDigest === delivery.digest
    ? { kind: "settled", settlement: prior, replayed: true }
    : { kind: "conflict" };
}

export function settleResult(
  deps: SettleDeps,
  projectId: string,
  delivery: Delivery,
  staged: Staged | undefined,
): Promise<Settled> {
  return deps.transact(async (tx): Promise<Settled> => {
    const prior = tx.settlement(projectId, delivery.sourceId, delivery.eventId);
    if (prior) return replaySettlement(prior, delivery);
    const attributed = attribute(tx, projectId, delivery);
    if ("kind" in attributed) return attributed;
    const { subject, report } = attributed;
    const state = tx.state(projectId, subject.runId);
    const operation = tx.operation(projectId, subject.runId, subject.attemptId);
    const verdict = evaluateSettlement({
      barrierOpen: tx.barrierOpen(projectId, subject.runId),
      state,
      operation,
      head: tx.head(projectId, subject.runId),
      subject,
      staged,
      deliveryDigest: delivery.digest,
      route: state && deps.route(state.cursor, report.kind),
    });
    if (!verdict.ok) return { kind: "quarantined", reason: verdict.reason };
    if (!state || !operation || !staged?.ok) throw new Error("Settlement eligibility invariant");
    const { next, events } = prepare(state, [
      { type: "settled", intentId: operation.operationKey },
      { type: "advanced", to: verdict.to, intents: verdict.intents },
    ]);
    const settlement: Settlement = {
      projectId,
      runId: subject.runId,
      operationKey: operation.operationKey,
      attemptId: subject.attemptId,
      sourceId: delivery.sourceId,
      sourceEventId: delivery.eventId,
      eventDigest: delivery.digest,
      expectedVersion: state.version,
      artifactIds: [staged.artifactId],
      outcome: "settled",
    };
    tx.commit({
      settlement,
      state: next,
      events,
      operation: { ...operation, status: "settled" },
      artifactId: staged.artifactId,
    });
    return { kind: "settled", settlement, replayed: false };
  });
}
