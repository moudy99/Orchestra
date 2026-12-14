import { canonical } from "../domain/canonical.ts";
import { decideControl, type Action, type Barrier } from "../domain/control.ts";
import { outstanding, type TestGroup } from "../domain/test-group.ts";
import type { JournalEvent, RunState } from "./ports/journal.ts";
import { fold } from "./run.ts";

export type RunView = Readonly<{ state: RunState; seen: ReadonlyMap<number, string> }>;
export type Applied =
  | Readonly<{ kind: "applied"; view: RunView }>
  | Readonly<{ kind: "ignored" | "early" }>
  | Readonly<{ kind: "conflict"; sequence: number }>;

export function hydrate(state: RunState): RunView {
  return { state, seen: new Map() };
}

export function applyNext(view: RunView, event: JournalEvent, keep: number): Applied {
  const { sequence } = event;
  if (event.runId !== view.state.runId) return { kind: "ignored" };
  const digest = canonical(event);
  if (sequence <= view.state.sequence) {
    const known = view.seen.get(sequence);
    return known === undefined || known === digest
      ? { kind: "ignored" }
      : { kind: "conflict", sequence };
  }
  if (sequence > view.state.sequence + 1) return { kind: "early" };
  const seen = new Map(view.seen).set(sequence, digest);
  seen.delete(sequence - keep);
  return { kind: "applied", view: { state: fold(view.state, [event]), seen } };
}

export type VisitView = Readonly<{
  runId: string;
  nodeId: string;
  visitId: string;
  round: number;
  operationKeys: readonly string[];
  attemptIds: readonly string[];
}>;
export type WorkflowAction = Action | "join";
export type WorkflowContext = Readonly<{
  limits: Readonly<Record<string, number>>;
  head: string;
  actorId: string;
  ownerId?: string;
  barrier?: Barrier;
  unsettledKeys?: readonly string[];
  group?: TestGroup;
  attempts?: Readonly<Record<string, readonly string[]>>;
}>;
export type WorkflowSnapshot = Readonly<{
  runId: string;
  sequence: number;
  current: string | null;
  visits: readonly VisitView[];
  active: readonly string[];
  head: string;
  remaining: Readonly<Record<string, number>>;
  allowedActions: readonly WorkflowAction[];
  waitingFor: Readonly<{ pause: readonly string[]; join: readonly string[] }>;
}>;
export type ActionCheck =
  | Readonly<{ ok: true; action: WorkflowAction }>
  | Readonly<{
      ok: false;
      action: WorkflowAction;
      reason: "pause-pending" | "missing-testers" | "not-available";
      assignments: readonly string[];
    }>;

const controls: readonly Action[] = ["pause", "resume", "cancel"];

function committed(state: RunState, events: readonly JournalEvent[]) {
  const bySequence = new Map<number, JournalEvent>();
  for (const event of events) {
    if (event.runId !== state.runId || event.sequence > state.sequence) continue;
    const known = bySequence.get(event.sequence);
    if (known && canonical(known) !== canonical(event))
      throw Error("Conflicting journal events at sequence " + event.sequence);
    bySequence.set(event.sequence, event);
  }
  return [...bySequence.values()].sort((a, b) => a.sequence - b.sequence);
}

function arrivals(state: RunState, events: readonly JournalEvent[], context: WorkflowContext) {
  const visits: VisitView[] = [];
  const rounds = new Map<string, number>();
  const arrive = (nodeId: string, sequence: number, operationKeys: readonly string[]) => {
    const round = (rounds.get(nodeId) ?? 0) + 1;
    rounds.set(nodeId, round);
    const attemptIds = operationKeys.flatMap((key) =>
      Object.hasOwn(context.attempts ?? {}, key) ? (context.attempts?.[key] ?? []) : [],
    );
    const visitId = state.runId + "/" + sequence;
    visits.push({ runId: state.runId, nodeId, visitId, round, operationKeys, attemptIds });
  };
  for (const { change, sequence } of committed(state, events)) {
    if (change.type === "started") arrive(change.cursor, sequence, []);
    if (change.type === "advanced")
      arrive(
        change.to,
        sequence,
        change.intents.map((intent) => intent.id),
      );
  }
  return visits;
}

function allowedControls(runId: string, context: WorkflowContext): Action[] {
  const { ownerId, actorId } = context;
  const barrier = context.barrier ?? {
    runId,
    version: 0,
    actorId: "",
    requestId: "",
    mode: "running",
    unsettledKeys: [],
    resumed: [],
  };
  const unsettled = context.unsettledKeys ?? barrier.unsettledKeys;
  return controls.filter((action) => {
    const probe = { actorId, requestId: "\u0000probe", expectedVersion: barrier.version, action };
    const decided = decideControl(barrier, ownerId, probe, unsettled);
    return decided.ok && !decided.replayed;
  });
}

export function projectWorkflow(
  state: RunState,
  events: readonly JournalEvent[],
  context: WorkflowContext,
): WorkflowSnapshot {
  const visits = arrivals(state, events, context);
  const remaining = Object.fromEntries(
    Object.entries(context.limits).map(([counter, limit]) => [
      counter,
      Math.max(0, limit - (state.counters[counter] ?? 0)),
    ]),
  );
  const pausing = context.barrier?.mode === "pausing";
  return {
    runId: state.runId,
    sequence: state.sequence,
    current: visits.at(-1)?.visitId ?? null,
    visits,
    active: state.pending.map((intent) => intent.id),
    head: context.head,
    remaining,
    allowedActions: allowedControls(state.runId, context),
    waitingFor: {
      pause: pausing ? [...(context.unsettledKeys ?? context.barrier?.unsettledKeys ?? [])] : [],
      join: context.group && context.group.joinKey === null ? outstanding(context.group) : [],
    },
  };
}

export function checkAction(snapshot: WorkflowSnapshot, action: WorkflowAction): ActionCheck {
  if (snapshot.allowedActions.includes(action)) return { ok: true, action };
  const { pause, join } = snapshot.waitingFor;
  if (action === "join" && join.length)
    return { ok: false, action, reason: "missing-testers", assignments: join };
  if (action !== "join" && pause.length)
    return { ok: false, action, reason: "pause-pending", assignments: pause };
  return { ok: false, action, reason: "not-available", assignments: [] };
}
