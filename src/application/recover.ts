import { settleBarrier, type ControlDeps, type SettledBarrier } from "./control.ts";
import { move, released, recordOutcome } from "./dispatch.ts";
import type { Dispatcher, Lookup, Operation, OperationStore } from "./ports/dispatch.ts";
import type { Budget, Visit } from "../domain/budget.ts";
import { admitWork } from "./admit-work.ts";
import type { Intent, OwnedJournal, RunState } from "./ports/journal.ts";
import { fold, genesis } from "./run.ts";

export type Recovery =
  | Readonly<{ outcome: "released" | "adopted" | "paused"; operation: Operation }>
  | Readonly<{ outcome: "held" | "not-found" | "lost" | "nothing-to-recover" }>;

export async function recover(
  store: OperationStore,
  dispatcher: Dispatcher,
  projectId: string,
  operationKey: string,
  now: number,
): Promise<Recovery> {
  const operation = await store.get(projectId, operationKey);
  if (!operation) return { outcome: "not-found" };
  const active = ["claimed", "sending", "uncertain"].includes(operation.status);
  if (!active) return { outcome: "nothing-to-recover" };
  if ((operation.claimExpiresAt ?? 0) > now) return { outcome: "held" };
  if (operation.status === "claimed") return release(store, operation);
  if (operation.route && !store.finish) return { outcome: "paused", operation };
  const found = await lookup(dispatcher, operation);
  if (found.kind === "not-found") return release(store, operation);
  if (found.kind === "uncertain" && operation.status === "uncertain")
    return { outcome: "paused", operation };
  const saved = await recordOutcome(store, operation, found);
  if (!saved.ok) {
    if (saved.reason === "lost") return { outcome: "lost" };
    return { outcome: "paused", operation };
  }
  const next = saved.operation;
  return { outcome: next.status === "uncertain" ? "paused" : "adopted", operation: next };
}

async function lookup(dispatcher: Dispatcher, operation: Operation): Promise<Lookup> {
  try {
    const result = await dispatcher.lookup(operation.operationKey, operation.attemptId);
    if (
      operation.route &&
      (result.kind === "not-found" ||
        !operation.attemptId ||
        result.attemptId !== operation.attemptId)
    )
      return { kind: "uncertain" };
    if (result.kind === "not-found" && operation.status === "uncertain")
      return { kind: "uncertain" };
    return result;
  } catch {
    return { kind: "uncertain" };
  }
}

async function release(store: OperationStore, operation: Operation): Promise<Recovery> {
  const pending = released(operation);
  return (await move(store, operation, pending))
    ? { outcome: "released", operation: pending }
    : { outcome: "lost" };
}

export type BarrierRecovery =
  (SettledBarrier & Readonly<{ ok: true }>) | Readonly<{ ok: false; reason: "not-found" }>;

export async function reconcileBarrier(
  deps: Pick<ControlDeps, "barriers" | "operations" | "stop">,
  projectId: string,
  runId: string,
): Promise<BarrierRecovery> {
  const settled = await settleBarrier(deps, projectId, runId);
  return settled ? { ok: true, ...settled } : { ok: false, reason: "not-found" };
}

export function recoverBudget(saved: Budget, subject: Visit, now: number) {
  const view = admitWork(saved, subject, now, "dispatch");
  if (saved.activeIntervals.some((span) => span.end === undefined))
    return { ...view, reason: "reconcile-time" } as const;
  return view;
}

export type Resumed =
  | Readonly<{ ok: true; state: RunState; pending: readonly Intent[] }>
  | Readonly<{ ok: false; reason: "not-found" | "other-owner" | "reconcile" }>;

function projection(state: RunState): string {
  const { sequence, cursor, question, counters, pending } = state;
  const counts = Object.entries(counters).sort();
  return JSON.stringify([sequence, cursor, question, counts, pending.map((i) => [i.id, i.kind])]);
}

export async function resumeRun(
  journal: OwnedJournal,
  ownerId: string,
  projectId: string,
  runId: string,
): Promise<Resumed> {
  const state = await journal.read(projectId, runId);
  if (!state) return { ok: false, reason: "not-found" };
  if ((await journal.owner(projectId, runId)) !== ownerId)
    return { ok: false, reason: "other-owner" };
  const events = (await journal.events(projectId, runId)).slice(0, state.sequence);
  const ordered = events.every((e, i) => e.runId === runId && e.sequence === i + 1);
  const rebuilt = fold(genesis(projectId, runId), events);
  if (!ordered || events.length !== state.sequence || projection(rebuilt) !== projection(state))
    return { ok: false, reason: "reconcile" };
  return { ok: true, state, pending: state.pending };
}
