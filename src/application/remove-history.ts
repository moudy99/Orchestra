import { canonical } from "../domain/canonical.ts";
import { partition, type Inventory, type Retained } from "../domain/retention.ts";

export type RemovalContext = Readonly<{ projectId: string; actorId: string }>;
export type RemovalIntent = Readonly<{
  projectId: string;
  selectedIds: readonly string[];
  runIds: readonly string[];
  expectedVersions: Readonly<Record<string, number>>;
  exclusiveIds: readonly string[];
  retainedIds: readonly Retained[];
  confirmationDigest: string;
}>;
export type RemovalProgress = Readonly<{
  tombstoned: boolean;
  pending: readonly string[];
  removed: readonly string[];
  retained: readonly Retained[];
  missing: readonly string[];
  finished: boolean;
}>;
export type RemovalJournal = Readonly<{
  read: (projectId: string, digest: string) => Promise<RemovalProgress | undefined>;
  write: (projectId: string, digest: string, progress: RemovalProgress) => Promise<void>;
}>;
export type Unlinked = "removed" | "missing" | Retained;
export type RemovalDeps = Readonly<{
  authorized: (ctx: RemovalContext) => Promise<boolean>;
  inventory: (projectId: string) => Promise<Inventory>;
  journal: RemovalJournal;
  tombstone: (
    projectId: string,
    digest: string,
    expectedVersions: Readonly<Record<string, number>>,
  ) => Promise<"tombstoned" | "conflict">;
  unlink: (
    projectId: string,
    artifactId: string,
    keep: (inventory: Inventory) => Retained | undefined,
  ) => Promise<Unlinked>;
  hash: (text: string) => string;
}>;
export type Removed =
  | Readonly<{
      ok: true;
      removed: readonly string[];
      retained: readonly Retained[];
      missing: readonly string[];
    }>
  | Readonly<{ ok: false; reason: "unavailable" | "invalid-intent" }>
  | Readonly<{ ok: false; reason: "inventory-changed"; intent: RemovalIntent }>;

const started: RemovalProgress = {
  tombstoned: false,
  pending: [],
  removed: [],
  retained: [],
  missing: [],
  finished: false,
};

function subject(intent: Omit<RemovalIntent, "confirmationDigest">) {
  const { projectId, selectedIds, runIds, expectedVersions, exclusiveIds, retainedIds } = intent;
  return canonical({ projectId, selectedIds, runIds, expectedVersions, exclusiveIds, retainedIds });
}

function intentOf(
  deps: RemovalDeps,
  projectId: string,
  inventory: Inventory,
  selected: readonly string[],
): RemovalIntent {
  const split = partition(inventory, selected);
  const draft = {
    projectId,
    selectedIds: [...new Set(selected)].sort(),
    runIds: split.runIds,
    expectedVersions: split.expectedVersions,
    exclusiveIds: split.exclusiveIds,
    retainedIds: split.retained,
  };
  return { ...draft, confirmationDigest: deps.hash(subject(draft)) };
}

export async function previewRemoval(
  deps: RemovalDeps,
  ctx: RemovalContext,
  runIds: readonly string[],
) {
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" } as const;
  const inventory = await deps.inventory(ctx.projectId);
  return { ok: true, intent: intentOf(deps, ctx.projectId, inventory, runIds) } as const;
}

function exclusive(intent: RemovalIntent, id: string) {
  return (inventory: Inventory): Retained | undefined => {
    const record = inventory.records.find((r) => r.artifactId === id);
    if (!record || !intent.runIds.includes(record.ownerRunId)) return { id, reason: "unknown-run" };
    if (record.location !== "owned") return { id, reason: "not-owned" };
    const removed = new Set(inventory.runs.filter((r) => r.removed).map((r) => r.runId));
    const live = (c: string) => !intent.runIds.includes(c) && !removed.has(c);
    return record.consumers.some(live) ? { id, reason: "shared" } : undefined;
  };
}

function outcome(intent: RemovalIntent, progress: RemovalProgress): Removed {
  const { removed, missing } = progress;
  return { ok: true, removed, retained: [...intent.retainedIds, ...progress.retained], missing };
}

async function removeRecords(deps: RemovalDeps, intent: RemovalIntent, from: RemovalProgress) {
  const { projectId, confirmationDigest } = intent;
  let progress = from;
  const save = async (next: RemovalProgress) => {
    progress = next;
    await deps.journal.write(projectId, confirmationDigest, next);
  };
  const settled = new Set([...progress.removed, ...progress.missing]);
  progress.retained.forEach((r) => settled.add(r.id));
  for (const id of intent.exclusiveIds.filter((x) => !settled.has(x))) {
    const wasPending = progress.pending.includes(id);
    if (!wasPending) await save({ ...progress, pending: [...progress.pending, id] });
    const result = await deps.unlink(projectId, id, exclusive(intent, id));
    const pending = progress.pending.filter((x) => x !== id);
    if (result === "removed" || (result === "missing" && wasPending))
      await save({ ...progress, pending, removed: [...progress.removed, id] });
    else if (result === "missing")
      await save({ ...progress, pending, missing: [...progress.missing, id] });
    else await save({ ...progress, pending, retained: [...progress.retained, result] });
  }
  await save({ ...progress, finished: true });
  return progress;
}

export async function confirmRemoval(
  deps: RemovalDeps,
  ctx: RemovalContext,
  intent: RemovalIntent,
): Promise<Removed> {
  if (!(await deps.authorized(ctx))) return { ok: false, reason: "unavailable" };
  const { projectId, confirmationDigest } = intent;
  if (projectId !== ctx.projectId || deps.hash(subject(intent)) !== confirmationDigest)
    return { ok: false, reason: "invalid-intent" };
  let progress = await deps.journal.read(projectId, confirmationDigest);
  if (progress?.finished) return outcome(intent, progress);
  const current = async () =>
    intentOf(deps, projectId, await deps.inventory(projectId), intent.selectedIds);
  if (!progress) {
    const fresh = await current();
    if (fresh.confirmationDigest !== confirmationDigest)
      return { ok: false, reason: "inventory-changed", intent: fresh };
    progress = started;
    await deps.journal.write(projectId, confirmationDigest, progress);
  }
  if (!progress.tombstoned) {
    const marked = await deps.tombstone(projectId, confirmationDigest, intent.expectedVersions);
    if (marked === "conflict")
      return { ok: false, reason: "inventory-changed", intent: await current() };
    progress = { ...progress, tombstoned: true };
    await deps.journal.write(projectId, confirmationDigest, progress);
  }
  return outcome(intent, await removeRecords(deps, intent, progress));
}
