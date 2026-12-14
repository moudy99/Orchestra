import { takeInventory, type Inventory } from "./inventory.ts";
import { checkManifest, type PackageManifest } from "./manifest.ts";
import { quiesce, withLifecycle, type LifecycleDeps } from "./preflight.ts";
import { verifyRemoval, type RemovalCheck } from "./verify-removal.ts";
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
export type UninstallDeps = LifecycleDeps &
  Readonly<{
    host: () => Promise<HostSnapshot>;
    links: () => Promise<readonly string[]>;
    removeOwned: (path: string, digest: string) => Promise<"removed" | "changed" | "missing">;
    unregister: (registrationId: string) => Promise<void>;
    removeEvidence: (
      paths: readonly string[],
      confirmation: string,
    ) => Promise<"removed" | "refused">;
    record: (uninstall: Uninstall) => Promise<void>;
    hash: (text: string) => string;
  }>;
export type UninstallRequest = Readonly<{
  manifests: readonly unknown[];
  holder: string;
  dataChoice: DataChoice;
}>;
export type UninstallRefusal =
  | "invalid-manifest"
  | "locked"
  | "uncertain-writer"
  | "redirected-location"
  | "registration-mismatch";
export type Uninstalled =
  | Readonly<{ ok: true; uninstall: Uninstall }>
  | Readonly<{ ok: false; reason: UninstallRefusal; item?: string; uninstall?: Uninstall }>;

const locked: Uninstalled = { ok: false, reason: "locked" };

export function evidenceConfirmation(reports: readonly string[], hash: (text: string) => string) {
  return hash(JSON.stringify([...reports].sort()));
}

function manifestsOf(values: readonly unknown[]) {
  const manifests: PackageManifest[] = [];
  for (const value of values) {
    const checked = checkManifest(value);
    if (!checked.ok) return undefined;
    manifests.push(checked.manifest);
  }
  const ids = new Set(manifests.map((m) => m.registrationId));
  return manifests.length && ids.size === 1 ? manifests : undefined;
}

function identityIssue(manifests: readonly PackageManifest[], inventory: Inventory) {
  if (inventory.blocking.length)
    return { reason: "redirected-location", item: inventory.blocking[0] } as const;
  const versions = new Set(manifests.map((m) => m.version));
  const foreign = inventory.registrations.find((r) => !versions.has(r.version));
  if (foreign) return { reason: "registration-mismatch", item: foreign.version } as const;
  return undefined;
}

async function removePayload(deps: UninstallDeps, inventory: Inventory) {
  const changed: string[] = [];
  for (const file of inventory.owned) {
    if ((await deps.removeOwned(file.path, file.digest)) === "changed") changed.push(file.path);
  }
  return changed;
}

async function settleData(deps: UninstallDeps, choice: DataChoice, reports: readonly string[]) {
  if (choice.kind === "retain" || !reports.length) return { removed: false, retained: reports };
  const expected = evidenceConfirmation(reports, deps.hash);
  if (choice.confirmation !== expected) return { removed: false, retained: reports };
  const outcome = await deps.removeEvidence(reports, expected);
  return outcome === "removed"
    ? { removed: true, retained: [] }
    : { removed: false, retained: reports };
}

async function proceed(
  deps: UninstallDeps,
  manifests: readonly PackageManifest[],
  request: UninstallRequest,
): Promise<Uninstalled> {
  const { registrationId } = manifests[0];
  const baseline = await deps.host();
  const inventory = takeInventory(manifests, baseline, await deps.links(), deps.hash);
  const issue = identityIssue(manifests, inventory);
  if (issue) return { ok: false, ...issue };
  const quiet = await quiesce(deps);
  if (!quiet.ok) return { ok: false, reason: quiet.reason, item: quiet.item };
  let record: Uninstall = {
    manifestId: registrationId + "@" + manifests.map((m) => m.version).join(","),
    registrationId,
    workerIds: quiet.stopped,
    dataChoice: "retain",
    remainingPaths: [],
    retainedReports: inventory.reports,
    stage: "stopped",
    check: null,
  };
  const save = async (changes: Partial<Uninstall>) => {
    record = { ...record, ...changes };
    await deps.record(record);
  };
  await save({});
  if (inventory.registrations.length) await deps.unregister(registrationId);
  await save({ stage: "unregistered" });
  const changed = await removePayload(deps, inventory);
  const remainingPaths = [...inventory.modified, ...inventory.unknown, ...inventory.linked];
  await save({ stage: "removed", remainingPaths: [...remainingPaths, ...changed].sort() });
  const data = await settleData(deps, request.dataChoice, inventory.reports);
  const check = verifyRemoval(baseline, await deps.host(), registrationId, data.retained);
  const stage = check.clean ? "complete" : "needs-attention";
  const dataChoice = data.removed ? "remove" : "retain";
  await save({ stage, check, dataChoice, retainedReports: data.retained });
  return { ok: true, uninstall: record };
}

export async function uninstall(
  deps: UninstallDeps,
  request: UninstallRequest,
): Promise<Uninstalled> {
  const manifests = manifestsOf(request.manifests);
  if (!manifests) return { ok: false, reason: "invalid-manifest" };
  return withLifecycle(deps, request.holder, () => proceed(deps, manifests, request), locked);
}
