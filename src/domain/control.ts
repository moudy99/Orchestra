export type Mode = "running" | "pausing" | "paused" | "cancelling" | "cancelled";
export type Action = "pause" | "resume" | "cancel";
export type Intent = Readonly<{ id: string; kind: string }>;
export type Barrier = Readonly<{
  runId: string;
  version: number;
  actorId: string;
  requestId: string;
  mode: Mode;
  unsettledKeys: readonly string[];
  resumed: readonly Intent[];
}>;
export type Control = Readonly<{
  actorId: string;
  requestId: string;
  expectedVersion: number;
  action: Action;
}>;
export type Refusal = "not-owner" | "version-conflict" | "key-conflict" | "cancelled" | "unsettled";
export type Decision =
  | Readonly<{ ok: true; barrier: Barrier; replayed: boolean }>
  | Readonly<{ ok: false; reason: Refusal }>;

const produces: Readonly<Record<Action, readonly Mode[]>> = {
  pause: ["pausing", "paused"],
  resume: ["running"],
  cancel: ["cancelling", "cancelled"],
};
const stopping: Readonly<Record<"pause" | "cancel", readonly [Mode, Mode]>> = {
  pause: ["pausing", "paused"],
  cancel: ["cancelling", "cancelled"],
};

export function isOpen(barrier: Barrier | undefined): boolean {
  return barrier?.mode === "running";
}

export function decideControl(
  barrier: Barrier,
  ownerId: string | undefined,
  control: Control,
  unsettledKeys: readonly string[],
): Decision {
  if (ownerId === undefined || control.actorId !== ownerId) return refuse("not-owner");
  if (control.requestId === barrier.requestId)
    return produces[control.action].includes(barrier.mode)
      ? { ok: true, barrier, replayed: true }
      : refuse("key-conflict");
  if (control.expectedVersion !== barrier.version) return refuse("version-conflict");
  if (produces[control.action].includes(barrier.mode)) return { ok: true, barrier, replayed: true };
  if (control.action !== "cancel" && produces.cancel.includes(barrier.mode))
    return refuse("cancelled");
  if (control.action === "resume" && barrier.mode === "pausing" && unsettledKeys.length > 0)
    return refuse("unsettled");
  const base = {
    runId: barrier.runId,
    version: barrier.version + 1,
    actorId: control.actorId,
    requestId: control.requestId,
  };
  if (control.action === "resume")
    return {
      ok: true,
      barrier: { ...base, mode: "running", unsettledKeys: [], resumed: [] },
      replayed: false,
    };
  const [pending, done] = stopping[control.action];
  const mode = unsettledKeys.length > 0 ? pending : done;
  return { ok: true, barrier: { ...base, mode, unsettledKeys, resumed: [] }, replayed: false };
}

export function reconcile(barrier: Barrier, unsettledKeys: readonly string[]): Barrier {
  if (barrier.mode === "running") return barrier;
  const [pending, done] =
    barrier.mode === "pausing" || barrier.mode === "paused" ? stopping.pause : stopping.cancel;
  const kept = barrier.unsettledKeys.filter((key) => unsettledKeys.includes(key));
  const added = unsettledKeys.filter((key) => !barrier.unsettledKeys.includes(key));
  const keys = [...kept, ...added];
  const mode = keys.length > 0 ? pending : done;
  if (mode === barrier.mode && keys.length === barrier.unsettledKeys.length && added.length === 0)
    return barrier;
  return { ...barrier, version: barrier.version + 1, mode, unsettledKeys: keys };
}

function refuse(reason: Refusal): Decision {
  return { ok: false, reason };
}
