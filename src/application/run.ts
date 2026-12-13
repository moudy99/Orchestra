import type {
  Change,
  Journal,
  JournalEvent,
  RunState,
  TransitionReceipt,
} from "./ports/journal.ts";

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
  const events: JournalEvent[] = [];
  let cursor = state.cursor;
  for (const [index, change] of changes.entries()) {
    events.push({ runId, sequence: state.sequence + index + 1, from: cursor, change });
    cursor = fold({ ...state, cursor }, [events[index]]).cursor;
  }
  const next = { ...fold(state, events), version: state.version + 1 };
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
