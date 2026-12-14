import { canonical } from "../domain/canonical.ts";
import { partition, type Inventory, type Retained } from "../domain/retention.ts";

export type RemovalContext = Readonly<{ projectId: string; actorId: string }>;
export type RemovalIntent = Readonly<{
  projectId: string;
  runIds: readonly string[];
  expectedVersions: Readonly<Record<string, number>>;
  exclusiveIds: readonly string[];
  retainedIds: readonly Retained[];
  confirmationDigest: string;
}>;
export type RemovalProgress = Readonly<{ done: readonly string[]; retained: readonly Retained[] }>;
export type RemovalJournal = Readonly<{
  read: (projectId: string, digest: string) => Promise<RemovalProgress | undefined>;
  begin: (intent: RemovalIntent) => Promise<void>;
  settle: (projectId: string, digest: string, id: string, retained?: Retained) => Promise<void>;
}>;
export type RemovalDeps = Readonly<{
  authorized: (ctx: RemovalContext) => Promise<boolean>;
  inventory: (projectId: string) => Promise<Inventory>;
  journal: RemovalJournal;
  tombstone: (projectId: string, runIds: readonly string[]) => Promise<void>;
  unlink: (projectId: string, artifactId: string) => Promise<"removed" | "missing">;
  hash: (text: string) => string;
}>;
export type Removed =
  | Readonly<{ ok: true; removed: readonly string[]; retained: readonly Retained[] }>
  | Readonly<{ ok: false; reason: "unavailable" | "invalid-intent" }>
  | Readonly<{ ok: false; reason: "inventory-changed"; intent: RemovalIntent }>;

function subject(intent: Omit<RemovalIntent, "confirmationDigest">) {
  const { projectId, runIds, expectedVersions, exclusiveIds, retainedIds } = intent;
  return canonical({ projectId, runIds, expectedVersions, exclusiveIds, retainedIds });
}

function intentOf(
  deps: RemovalDeps,
  projectId: string,
  inventory: Inventory,
  runIds: readonly string[],
) {
  const split = partition(inventory, runIds);
  const draft = {
    projectId,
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

function stillExclusive(
  inventory: Inventory,
  intent: RemovalIntent,
  id: string,
): Retained | undefined {
  const record = inventory.records.find((r) => r.artifactId === id);
  if (!record || !intent.runIds.includes(record.ownerRunId)) return { id, reason: "unknown-run" };
  if (record.location !== "owned") return { id, reason: "not-owned" };
  const removed = new Set(inventory.runs.filter((r) => r.removed).map((r) => r.runId));
  const survivors = record.consumers.filter((c) => !intent.runIds.includes(c) && !removed.has(c));
  return survivors.length > 0 ? { id, reason: "shared" } : undefined;
}

async function checkStart(
  deps: RemovalDeps,
  intent: RemovalIntent,
  inventory: Inventory,
  resuming: boolean,
): Promise<RemovalIntent | undefined> {
  const fresh = intentOf(deps, intent.projectId, inventory, intent.runIds);
  if (!resuming) return fresh.confirmationDigest === intent.confirmationDigest ? undefined : fresh;
  const active = inventory.runs.some((r) => intent.runIds.includes(r.runId) && r.active);
  return active ? fresh : undefined;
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
  const progress = await deps.journal.read(projectId, confirmationDigest);
  const changed = await checkStart(deps, intent, await deps.inventory(projectId), !!progress);
  if (changed) return { ok: false, reason: "inventory-changed", intent: changed };
  if (!progress) await deps.journal.begin(intent);
  await deps.tombstone(projectId, intent.runIds);
  const done = new Set(progress?.done);
  const retained = [...intent.retainedIds, ...(progress?.retained ?? [])];
  const removed = intent.exclusiveIds.filter(
    (id) => done.has(id) && !retained.some((r) => r.id === id),
  );
  for (const id of intent.exclusiveIds.filter((x) => !done.has(x))) {
    const keep = stillExclusive(await deps.inventory(projectId), intent, id);
    if (!keep) await deps.unlink(projectId, id);
    await deps.journal.settle(projectId, confirmationDigest, id, keep);
    if (keep) retained.push(keep);
    else removed.push(id);
  }
  return { ok: true, removed, retained };
}
