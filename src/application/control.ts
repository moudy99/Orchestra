import { decideControl, type Barrier, type Control, type Refusal } from "../domain/control.ts";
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
  | Readonly<{ ok: true; barrier: Barrier; replayed: boolean; resumed: readonly Intent[] }>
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
  if (decision.replayed) return { ...decision, resumed: [] };
  let resumed: readonly Intent[] = [];
  if (control.action === "resume") {
    const check = await deps.revalidate(projectId, runId);
    if (!check.ok) return { ok: false, reason: "ineligible", detail: check.reason };
    resumed = check.intents;
  }
  if (!(await deps.barriers.compareAndSet(projectId, barrier.version, decision.barrier)))
    return { ok: false, reason: "version-conflict" };
  for (const key of decision.barrier.unsettledKeys) {
    try {
      await deps.stop(key);
    } catch {
      continue;
    }
  }
  return { ok: true, barrier: decision.barrier, replayed: false, resumed };
}
