import { canonical } from "../domain/canonical.ts";
import type { Mode } from "../domain/control.ts";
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
  attemptIds: readonly string[];
}>;
export type WorkflowAction = "pause" | "resume" | "cancel" | "join";
export type WorkflowContext = Readonly<{
  limits: Readonly<Record<string, number>>;
  head: string;
  mode?: Mode;
  unsettledKeys?: readonly string[];
  group?: TestGroup;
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

const byMode: Readonly<Record<Mode, readonly WorkflowAction[]>> = {
  running: ["pause", "cancel"],
  pausing: ["cancel"],
  paused: ["resume", "cancel"],
  cancelling: [],
  cancelled: [],
};

function arrivals(runId: string, events: readonly JournalEvent[]) {
  const visits: VisitView[] = [];
  const rounds = new Map<string, number>();
  const arrive = (nodeId: string, sequence: number, attemptIds: readonly string[]) => {
    const round = (rounds.get(nodeId) ?? 0) + 1;
    rounds.set(nodeId, round);
    visits.push({ runId, nodeId, visitId: runId + "/" + sequence, round, attemptIds });
  };
  for (const event of events) {
    if (event.runId !== runId) continue;
    const { change } = event;
    if (change.type === "started") arrive(change.cursor, event.sequence, []);
    if (change.type === "advanced")
      arrive(
        change.to,
        event.sequence,
        change.intents.map((intent) => intent.id),
      );
  }
  return visits;
}

export function projectWorkflow(
  state: RunState,
  events: readonly JournalEvent[],
  context: WorkflowContext,
): WorkflowSnapshot {
  const visits = arrivals(state.runId, events);
  const remaining = Object.fromEntries(
    Object.entries(context.limits).map(([counter, limit]) => [
      counter,
      Math.max(0, limit - (state.counters[counter] ?? 0)),
    ]),
  );
  const join = context.group ? outstanding(context.group) : [];
  const actions = byMode[context.mode ?? "running"];
  const joinable = context.group !== undefined && join.length === 0;
  return {
    runId: state.runId,
    sequence: state.sequence,
    current: visits.at(-1)?.visitId ?? null,
    visits,
    active: state.pending.map((intent) => intent.id),
    head: context.head,
    remaining,
    allowedActions: joinable ? [...actions, "join"] : actions,
    waitingFor: {
      pause: context.mode === "pausing" ? [...(context.unsettledKeys ?? [])] : [],
      join,
    },
  };
}

export function checkAction(snapshot: WorkflowSnapshot, action: WorkflowAction): ActionCheck {
  if (snapshot.allowedActions.includes(action)) return { ok: true, action };
  const { pause, join } = snapshot.waitingFor;
  if (action === "join" && join.length)
    return { ok: false, action, reason: "missing-testers", assignments: join };
  if (pause.length) return { ok: false, action, reason: "pause-pending", assignments: pause };
  return { ok: false, action, reason: "not-available", assignments: [] };
}
