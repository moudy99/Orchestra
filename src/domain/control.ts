export type Mode = "running" | "pausing" | "paused" | "cancelling" | "cancelled";
export type Action = "pause" | "resume" | "cancel";
export type Barrier = Readonly<{
  runId: string;
  version: number;
  actorId: string;
  requestId: string;
  mode: Mode;
  unsettledKeys: readonly string[];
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
  if (control.action === "resume" && barrier.mode === "pausing") return refuse("unsettled");
  const base = {
    runId: barrier.runId,
    version: barrier.version + 1,
    actorId: control.actorId,
    requestId: control.requestId,
  };
  if (control.action === "resume")
    return { ok: true, barrier: { ...base, mode: "running", unsettledKeys: [] }, replayed: false };
  const [pending, done] = stopping[control.action];
  const mode = unsettledKeys.length > 0 ? pending : done;
  return { ok: true, barrier: { ...base, mode, unsettledKeys }, replayed: false };
}

export function reconcile(barrier: Barrier, unsettledKeys: readonly string[]): Barrier {
  if (barrier.mode !== "pausing" && barrier.mode !== "cancelling") return barrier;
  const remaining = barrier.unsettledKeys.filter((key) => unsettledKeys.includes(key));
  if (remaining.length === barrier.unsettledKeys.length) return barrier;
  const done = barrier.mode === "pausing" ? "paused" : "cancelled";
  return {
    ...barrier,
    version: barrier.version + 1,
    mode: remaining.length > 0 ? barrier.mode : done,
    unsettledKeys: remaining,
  };
}

function refuse(reason: Refusal): Decision {
  return { ok: false, reason };
}
