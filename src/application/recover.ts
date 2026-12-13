import { settleBarrier, type ControlDeps, type SettledBarrier } from "./control.ts";
import { move, released, settle } from "./dispatch.ts";
import type { Dispatcher, Lookup, Operation, OperationStore } from "./ports/dispatch.ts";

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
  let found: Lookup;
  try {
    found = await dispatcher.lookup(operationKey);
  } catch {
    found = { kind: "uncertain" };
  }
  if (found.kind === "not-found") {
    if (operation.status === "uncertain") return { outcome: "paused", operation };
    return release(store, operation);
  }
  const next = settle(operation, found);
  if (next.status === "uncertain") {
    if (operation.status === "uncertain") return { outcome: "paused", operation };
    return (await move(store, operation, next))
      ? { outcome: "paused", operation: next }
      : { outcome: "lost" };
  }
  return (await move(store, operation, next))
    ? { outcome: "adopted", operation: next }
    : { outcome: "lost" };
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
