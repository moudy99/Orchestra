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
  open: (operation: Operation) => boolean;
  granted: (operation: Operation) => boolean;
}>;
export type Moved =
  | Readonly<{ ok: true; operation: Operation }>
  | Readonly<{
      ok: false;
      reason: "not-found" | "not-pending" | "paused" | "denied" | "lost" | "superseded";
    }>;

export async function move(
  store: OperationStore,
  current: Operation,
  next: Operation,
): Promise<boolean> {
  if (!forward[current.status].includes(next.status)) throw new Error("Backward attempt status");
  if (next.projectId !== current.projectId || next.operationKey !== current.operationKey)
    throw new Error("Operation identity changed");
  const { projectId, operationKey, status, claimToken, attemptId } = current;
  return store.compareAndSet({ projectId, operationKey, status, claimToken, attemptId }, next);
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
  if (operation.status !== "pending") return { ok: false, reason: "not-pending" };
  if (!guards.open(operation)) return { ok: false, reason: "paused" };
  if (!guards.granted(operation)) return { ok: false, reason: "denied" };
  const next: Operation = {
    ...operation,
    status: "claimed",
    attemptId: lease.attemptId,
    claimToken: lease.token,
    claimExpiresAt: lease.now + lease.durationMs,
  };
  return (await move(store, operation, next)) ? { ok: true, operation: next } : lost();
}

export type SendDeps = Readonly<{
  store: OperationStore;
  dispatcher: Dispatcher;
  guards: Guards;
}>;
export type Holder = Readonly<{ token: string; now: number }>;

function blockedBy(guards: Guards, operation: Operation): "paused" | "denied" | undefined {
  if (!guards.open(operation)) return "paused";
  if (!guards.granted(operation)) return "denied";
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
  const refused = blockedBy(guards, operation);
  if (refused) return { ok: false, reason: refused };
  const sending: Operation = { ...operation, status: "sending" };
  if (!(await move(store, operation, sending))) return { ok: false, reason: "superseded" };
  const blocked = blockedBy(guards, sending);
  if (blocked)
    return (await move(store, sending, released(sending)))
      ? { ok: false, reason: blocked }
      : lost();
  let outcome: DispatchOutcome;
  try {
    outcome = await dispatcher.send({
      effectKey: operationKey,
      runId: operation.runId,
      visitId: operation.visitId,
      assignmentId: operation.assignmentId,
      attemptId: operation.attemptId,
    });
  } catch {
    outcome = { kind: "uncertain" };
  }
  const next = settle(sending, outcome);
  return (await move(store, sending, next)) ? { ok: true, operation: next } : lost();
}

export function settle(operation: Operation, outcome: DispatchOutcome): Operation {
  if (outcome.kind === "accepted" || outcome.kind === "result")
    return { ...operation, status: "acknowledged", externalId: outcome.externalId };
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
