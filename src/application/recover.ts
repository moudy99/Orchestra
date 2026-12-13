import { move, settle } from "./dispatch.ts";
import type { Dispatcher, Operation, OperationStore } from "./ports/dispatch.ts";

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
  if ((operation.claimExpiresAt ?? Infinity) > now) return { outcome: "held" };
  if (operation.status === "claimed") return release(store, operation);
  const found = await dispatcher.lookup(operationKey);
  if (found.kind === "not-found") {
    if (operation.status === "uncertain") return { outcome: "paused", operation };
    const uncertain: Operation = { ...operation, status: "uncertain" };
    if (!(await move(store, operation, uncertain))) return { outcome: "lost" };
    return release(store, uncertain);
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
  const { attemptId, claimToken, claimExpiresAt, ...rest } = operation;
  const pending: Operation = { ...rest, status: "pending" };
  return (await move(store, operation, pending))
    ? { outcome: "released", operation: pending }
    : { outcome: "lost" };
}
