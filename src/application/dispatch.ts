import { BudgetError } from "../domain/budget.ts";
import { alternate, type Failure } from "../domain/binding.ts";
import { admitWork, closeAttempt, reserve, type LiveWork } from "./admit-work.ts";
import type {
  AttemptStatus,
  DispatchOutcome,
  Dispatcher,
  Operation,
  OperationStore,
} from "./ports/dispatch.ts";

const forward: Readonly<Record<AttemptStatus, readonly AttemptStatus[]>> = {
  pending: ["claimed"],
  claimed: ["sending", "pending"],
  sending: ["acknowledged", "uncertain", "settled", "pending"],
  acknowledged: ["settled"],
  uncertain: ["acknowledged", "settled"],
  settled: [],
};

export type Guards = Readonly<{
  work?: (operation: Operation) => LiveWork | undefined;
  open: (operation: Operation) => boolean;
  granted: (operation: Operation) => boolean;
}>;
export type Moved =
  | Readonly<{ ok: true; operation: Operation }>
  | Readonly<{
      ok: false;
      reason:
        | "not-found"
        | "not-pending"
        | "paused"
        | "denied"
        | "lost"
        | "superseded"
        | Failure
        | "capacity-exhausted"
        | "reconcile"
        | NonNullable<ReturnType<typeof admitWork>["reason"]>;
    }>;

// Only claim can authorize a new attempt after a proven capacity refusal.
const capacityRetry = Symbol("capacity retry");
const confirmedUnsent = Symbol("confirmed unsent");

export async function move(
  store: OperationStore,
  current: Operation,
  next: Operation,
  cause?: typeof capacityRetry | typeof confirmedUnsent,
): Promise<boolean> {
  const retrying =
    cause === capacityRetry && current.status === "settled" && next.status === "claimed";
  if (!retrying && !forward[current.status].includes(next.status))
    throw new Error("Backward attempt status");
  if (next.projectId !== current.projectId || next.operationKey !== current.operationKey)
    throw new Error("Operation identity changed");
  const { projectId, operationKey, status, claimToken, attemptId } = current;
  if (current.route && (next.status === "settled" || cause === confirmedUnsent)) {
    if (!store.finish || !attemptId) return false;
    return store.finish(current, next, (budget, now) =>
      closeAttempt(budget, current, attemptId, now),
    );
  }
  return store.compareAndSet({ projectId, operationKey, status, claimToken, attemptId }, next);
}

function retry(op: Operation, guards: Guards): Moved {
  const { route, failure, attemptId, priorAttempts = [], ...rest } = op;
  if (!route || op.status !== "settled" || !failure || !attemptId)
    return { ok: false, reason: "not-pending" };
  if (failure !== "quota" && failure !== "rate-limit") return { ok: false, reason: failure };
  const history = [
    ...priorAttempts,
    { attemptId, status: op.status, binding: route.current, failure },
  ];
  const used = history.flatMap((item) => (item.binding ? [item.binding] : []));
  const next = alternate(route, used, (candidate) => guards.granted({ ...op, route: candidate }));
  if (!next) return { ok: false, reason: "capacity-exhausted" };
  return { ok: true, operation: { ...rest, route: next, priorAttempts: history } };
}

export async function claim(
  store: OperationStore,
  guards: Guards,
  projectId: string,
  operationKey: string,
  lease: Readonly<{ token: string; attemptId: string; now: number; durationMs: number }>,
): Promise<Moved> {
  const operation = await store.get(projectId, operationKey);
  if (!operation) return { ok: false, reason: "not-found" };
  if (operation.route && operation.status === "uncertain")
    return { ok: false, reason: "reconcile" };
  const candidate =
    operation.status === "pending" ? ({ ok: true, operation } as const) : retry(operation, guards);
  if (!candidate.ok) return candidate;
  if (
    operation.route &&
    (!lease.attemptId ||
      candidate.operation.priorAttempts?.some((p) => p.attemptId === lease.attemptId))
  )
    return { ok: false, reason: "superseded" };
  const reason = checkAccess(guards, candidate.operation);
  if (reason) return { ok: false, reason };
  const next: Operation = {
    ...candidate.operation,
    status: "claimed",
    attemptId: lease.attemptId,
    claimToken: lease.token,
    claimExpiresAt: lease.now + lease.durationMs,
  };
  const cause = operation.status === "settled" ? capacityRetry : undefined;
  return (await move(store, operation, next, cause)) ? { ok: true, operation: next } : lost();
}

export type SendDeps = Readonly<{
  store: OperationStore;
  dispatcher: Dispatcher;
  guards: Guards;
}>;
export type Holder = Readonly<{ token: string; now: number }>;

function checkAccess(guards: Guards, operation: Operation, reserveAttempt = false) {
  if (!guards.open(operation)) return "paused";
  if (!guards.granted(operation)) return "denied";
  if (!operation.route) return undefined;
  const binding = operation.route.current;
  if (binding.projectId !== operation.projectId || binding.assignmentId !== operation.assignmentId)
    return "denied";
  try {
    const work = guards.work?.(operation);
    if (!work) return "paused";
    const { reason } = admitWork(work.budget, operation, work.now, "dispatch");
    if (reason) return reason;
    if (reserveAttempt && work.now >= (operation.claimExpiresAt ?? 0)) return "superseded";
    if (reserveAttempt && operation.attemptId && !reserve(work, operation, operation.attemptId))
      return "lost";
  } catch (error) {
    if (error instanceof BudgetError) return "reconcile";
    throw error;
  }
  return undefined;
}

export async function send(
  { store, dispatcher, guards }: SendDeps,
  projectId: string,
  operationKey: string,
  { token, now }: Holder,
): Promise<Moved> {
  const operation = await store.get(projectId, operationKey);
  if (!operation) return { ok: false, reason: "not-found" };
  if (
    operation.status !== "claimed" ||
    operation.claimToken !== token ||
    !operation.attemptId ||
    (operation.claimExpiresAt ?? 0) <= now
  )
    return { ok: false, reason: "superseded" };
  if (operation.route && !store.finish) return { ok: false, reason: "paused" };
  const refused = checkAccess(guards, operation);
  if (refused) return { ok: false, reason: refused };
  const sending: Operation = { ...operation, status: "sending" };
  if (!(await move(store, operation, sending))) return { ok: false, reason: "superseded" };
  const blocked = checkAccess(guards, sending, true);
  if (blocked)
    return (await move(store, sending, released(sending)))
      ? { ok: false, reason: blocked }
      : lost();
  let outcome: DispatchOutcome;
  try {
    outcome = await dispatcher.send({
      ...(operation.route && {
        binding: operation.route.current,
        inputDigests: operation.route.inputDigests,
        newThread: true,
      }),
      effectKey: operationKey,
      runId: operation.runId,
      visitId: operation.visitId,
      assignmentId: operation.assignmentId,
      attemptId: operation.attemptId,
    });
  } catch {
    outcome = { kind: "uncertain" };
  }
  return recordOutcome(store, sending, outcome);
}

export async function recordOutcome(
  store: OperationStore,
  current: Operation,
  outcome: DispatchOutcome,
): Promise<Moved> {
  const next = settle(current, outcome);
  const cause = outcome.kind === "unsent" ? confirmedUnsent : undefined;
  try {
    return (await move(store, current, next, cause)) ? { ok: true, operation: next } : lost();
  } catch (error) {
    if (error instanceof BudgetError) return { ok: false, reason: "reconcile" };
    throw error;
  }
}

export function settle(operation: Operation, outcome: DispatchOutcome): Operation {
  if (operation.route && outcome.kind === "result")
    return { ...operation, status: "settled", externalId: outcome.externalId };
  if (outcome.kind === "accepted" || outcome.kind === "result")
    return { ...operation, status: "acknowledged", externalId: outcome.externalId };
  if (outcome.kind === "refused")
    return { ...operation, status: "settled", failure: outcome.failure };
  if (operation.route && outcome.kind === "rejected")
    return { ...operation, status: "settled", failure: "unknown" };
  if (outcome.kind === "rejected")
    return { ...operation, status: "settled", rejection: outcome.reason };
  if (outcome.kind === "unsent") return released(operation);
  return { ...operation, status: "uncertain" };
}

export function released(operation: Operation): Operation {
  const { attemptId, claimToken, claimExpiresAt, priorAttempts = [], ...rest } = operation;
  const prior = attemptId ? [{ attemptId, status: operation.status }] : [];
  return { ...rest, status: "pending", priorAttempts: [...priorAttempts, ...prior] };
}

function lost(): Moved {
  return { ok: false, reason: "lost" };
}
