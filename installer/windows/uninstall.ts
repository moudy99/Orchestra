import { takeInventory, type Inventory } from "./inventory.ts";
import { canonicalJSON, checkManifest, type PackageManifest } from "./manifest.ts";
import { quiesce, unsettledWriter, withLifecycle, type LifecycleDeps } from "./preflight.ts";
import type { ManifestStore } from "./upgrade.ts";
import { verifyRemoval, type EvidenceItem, type RemovalCheck } from "./verify-removal.ts";
import type { HostSnapshot } from "./verify.ts";

export type DataChoice =
  Readonly<{ kind: "retain" }> | Readonly<{ kind: "remove"; confirmation: string | null }>;
export type UninstallStage =
  "stopped" | "unregistered" | "removed" | "complete" | "needs-attention";
export type Uninstall = Readonly<{
  manifestId: string;
  registrationId: string;
  workerIds: readonly string[];
  dataChoice: "retain" | "remove";
  remainingPaths: readonly string[];
  retainedReports: readonly string[];
  stage: UninstallStage;
  check: RemovalCheck | null;
}>;
export type EvidenceList = Readonly<{ scope: string; items: readonly EvidenceItem[] }>;
export type UninstallDeps = LifecycleDeps &
  Readonly<{
    host: () => Promise<HostSnapshot>;
    links: () => Promise<readonly string[]>;
    manifests: Pick<ManifestStore, "list">;
    removeOwned: (
      path: string,
      digest: string,
    ) => Promise<"removed" | "changed" | "missing" | "redirected">;
    unregister: (registrationId: string, version: string) => Promise<"removed" | "changed">;
    evidence: () => Promise<EvidenceList>;
    removeEvidence: (
      items: readonly EvidenceItem[],
      confirmation: string,
    ) => Promise<readonly string[]>;
    record: (uninstall: Uninstall) => Promise<void>;
    hash: (text: string) => string;
  }>;
export type UninstallRequest = Readonly<{ holder: string; dataChoice: DataChoice }>;
export type UninstallRefusal =
  | "not-installed"
  | "invalid-manifest"
  | "locked"
  | "uncertain-writer"
  | "redirected-location"
  | "registration-mismatch";
export type Uninstalled =
  | Readonly<{ ok: true; uninstall: Uninstall }>
  | Readonly<{ ok: false; reason: UninstallRefusal; item?: string; uninstall?: Uninstall }>;
type Context = Readonly<{
  deps: UninstallDeps;
  manifests: readonly PackageManifest[];
  baseline: HostSnapshot;
  inventory: Inventory;
}>;

const locked: Uninstalled = { ok: false, reason: "locked" };

export function evidenceConfirmation(list: EvidenceList, hash: (text: string) => string) {
  const items = [...list.items].sort((a, b) => (a.evidenceId < b.evidenceId ? -1 : 1));
  return hash(canonicalJSON({ scope: list.scope, items }));
}

async function trustedManifests(deps: UninstallDeps) {
  const manifests: PackageManifest[] = [];
  for (const value of await deps.manifests.list()) {
    const checked = checkManifest(value);
    if (!checked.ok) return "invalid-manifest";
    manifests.push(checked.manifest);
  }
  if (!manifests.length) return "not-installed";
  const ids = new Set(manifests.map((m) => m.registrationId));
  return ids.size === 1 ? manifests : "invalid-manifest";
}

async function survey(deps: UninstallDeps, manifests: readonly PackageManifest[]) {
  const host = await deps.host();
  const inventory = takeInventory(manifests, host, await deps.links(), deps.hash);
  if (inventory.blocking.length)
    return { ok: false, reason: "redirected-location", item: inventory.blocking[0] } as const;
  const versions = new Set(manifests.map((m) => m.version));
  const foreign = inventory.registrations.find((r) => !versions.has(r.version));
  if (foreign)
    return { ok: false, reason: "registration-mismatch", item: foreign.version } as const;
  return { ok: true, host, inventory } as const;
}

async function unregisterAll(ctx: Context) {
  for (const r of ctx.inventory.registrations) {
    const outcome = await ctx.deps.unregister(r.registrationId, r.version);
    if (outcome === "changed") return r.version;
  }
  return undefined;
}

async function removePayload(ctx: Context) {
  const left: string[] = [];
  for (const file of ctx.inventory.owned) {
    const outcome = await ctx.deps.removeOwned(file.path, file.digest);
    if (outcome === "changed" || outcome === "redirected") left.push(file.path);
  }
  return left;
}

async function settleData(deps: UninstallDeps, choice: DataChoice) {
  const list = await deps.evidence();
  const all = list.items.map((e) => e.evidenceId).sort();
  if (choice.kind === "retain" || !list.items.length) return { removed: false, list, kept: all };
  const expected = evidenceConfirmation(list, deps.hash);
  if (choice.confirmation !== expected) return { removed: false, list, kept: all };
  const removed = new Set(await deps.removeEvidence(list.items, expected));
  return { removed: removed.size > 0, list, kept: all.filter((id) => !removed.has(id)) };
}

async function proceed(ctx: Context, request: UninstallRequest): Promise<Uninstalled> {
  const { deps, manifests } = ctx;
  const { registrationId } = manifests[0];
  const quiet = await quiesce(deps);
  if (!quiet.ok) return { ok: false, reason: quiet.reason, item: quiet.item };
  const settled = await survey(deps, manifests);
  if (!settled.ok) return settled;
  const current: Context = { ...ctx, inventory: settled.inventory };
  let record: Uninstall = {
    manifestId: registrationId + "@" + manifests.map((m) => m.version).join(","),
    registrationId,
    workerIds: quiet.stopped,
    dataChoice: "retain",
    remainingPaths: [],
    retainedReports: [],
    stage: "stopped",
    check: null,
  };
  const save = async (changes: Partial<Uninstall>) => {
    record = { ...record, ...changes };
    await deps.record(record);
  };
  await save({});
  const replaced = await unregisterAll(current);
  if (replaced !== undefined) {
    await save({ stage: "needs-attention" });
    return { ok: false, reason: "registration-mismatch", item: replaced, uninstall: record };
  }
  await save({ stage: "unregistered" });
  const left = await removePayload(current);
  const { modified, unknown, linked } = current.inventory;
  const remainingPaths = [...modified, ...unknown, ...linked, ...left].sort();
  await save({ stage: "removed", remainingPaths });
  const data = await settleData(deps, request.dataChoice);
  const check = verifyRemoval({
    baseline: ctx.baseline,
    after: await deps.host(),
    registrationId,
    ownedPaths: current.inventory.owned.map((f) => f.path),
    retained: data.list.items.filter((e) => data.kept.includes(e.evidenceId)),
    evidenceAfter: (await deps.evidence()).items,
  });
  await save({
    stage: check.clean ? "complete" : "needs-attention",
    check,
    dataChoice: data.removed ? "remove" : "retain",
    retainedReports: data.kept,
  });
  return { ok: true, uninstall: record };
}

export async function uninstall(
  deps: UninstallDeps,
  request: UninstallRequest,
): Promise<Uninstalled> {
  return withLifecycle(
    deps,
    request.holder,
    async () => {
      const manifests = await trustedManifests(deps);
      if (typeof manifests === "string") return { ok: false, reason: manifests };
      const surveyed = await survey(deps, manifests);
      if (!surveyed.ok) return surveyed;
      const writer = await unsettledWriter(deps);
      if (writer !== undefined) return { ok: false, reason: "uncertain-writer", item: writer };
      const ctx = { deps, manifests, baseline: surveyed.host, inventory: surveyed.inventory };
      return proceed(ctx, request);
    },
    locked,
  );
}
