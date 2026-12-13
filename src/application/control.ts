import {
  decideControl,
  reconcile,
  type Barrier,
  type Control,
  type Refusal,
} from "../domain/control.ts";
import type { Operation } from "./ports/dispatch.ts";
import type { Intent } from "./ports/journal.ts";

export type BarrierStore = {
  get(projectId: string, runId: string): Promise<Barrier | undefined>;
  compareAndSet(projectId: string, expectedVersion: number, next: Barrier): Promise<boolean>;
};
export type Revalidation =
  Readonly<{ ok: true; intents: readonly Intent[] }> | Readonly<{ ok: false; reason: string }>;
export type ControlDeps = Readonly<{
  barriers: BarrierStore;
  owner: (projectId: string, runId: string) => string | undefined;
  operations: (projectId: string, runId: string) => Promise<readonly Operation[]>;
  stop: (effectKey: string) => Promise<void>;
  revalidate: (projectId: string, runId: string) => Promise<Revalidation>;
}>;
export type Controlled =
  | Readonly<{
      ok: true;
      barrier: Barrier;
      replayed: boolean;
      resumed: readonly Intent[];
      stopFailed: readonly string[];
    }>
  | Readonly<{ ok: false; reason: Refusal | "not-found" | "ineligible"; detail?: string }>;

export function unsettled(operations: readonly Operation[]): readonly string[] {
  return operations
    .filter(
      (o) => o.status === "sending" || o.status === "acknowledged" || o.status === "uncertain",
    )
    .map((o) => o.operationKey);
}

export async function controlRun(
  deps: ControlDeps,
  projectId: string,
  runId: string,
  control: Control,
): Promise<Controlled> {
  const barrier = await deps.barriers.get(projectId, runId);
  if (!barrier) return { ok: false, reason: "not-found" };
  const keys = unsettled(await deps.operations(projectId, runId));
  const decision = decideControl(barrier, deps.owner(projectId, runId), control, keys);
  if (!decision.ok) return decision;
  if (decision.replayed) {
    const settled = await settleBarrier(deps, projectId, runId);
    const resumed = control.requestId === barrier.requestId ? barrier.resumed : [];
    return { ok: true, replayed: true, resumed, ...(settled ?? { barrier, stopFailed: [] }) };
  }
  if (control.action === "resume")
    return resume(deps, projectId, runId, barrier.version, decision.barrier);
  if (!(await deps.barriers.compareAndSet(projectId, barrier.version, decision.barrier)))
    return { ok: false, reason: "version-conflict" };
  const settled = await settleBarrier(deps, projectId, runId);
  if (!settled) return { ok: false, reason: "not-found" };
  return { ok: true, replayed: false, resumed: [], ...settled };
}

export type SettledBarrier = Readonly<{ barrier: Barrier; stopFailed: readonly string[] }>;

export async function settleBarrier(
  deps: Pick<ControlDeps, "barriers" | "operations" | "stop">,
  projectId: string,
  runId: string,
): Promise<SettledBarrier | undefined> {
  for (;;) {
    const stored = await deps.barriers.get(projectId, runId);
    if (!stored) return undefined;
    const next = reconcile(stored, unsettled(await deps.operations(projectId, runId)));
    if (next === stored || (await deps.barriers.compareAndSet(projectId, stored.version, next)))
      return { barrier: next, stopFailed: await requestStops(deps, next.unsettledKeys) };
  }
}

export async function requestStops(
  deps: Pick<ControlDeps, "stop">,
  keys: readonly string[],
): Promise<readonly string[]> {
  const failed: string[] = [];
  for (const key of keys) {
    try {
      await deps.stop(key);
    } catch {
      failed.push(key);
    }
  }
  return failed;
}

async function resume(
  deps: ControlDeps,
  projectId: string,
  runId: string,
  expectedVersion: number,
  decided: Barrier,
): Promise<Controlled> {
  const check = await deps.revalidate(projectId, runId);
  if (!check.ok) return { ok: false, reason: "ineligible", detail: check.reason };
  const next = { ...decided, resumed: check.intents };
  if (!(await deps.barriers.compareAndSet(projectId, expectedVersion, next)))
    return { ok: false, reason: "version-conflict" };
  return { ok: true, barrier: next, replayed: false, resumed: check.intents, stopFailed: [] };
}
