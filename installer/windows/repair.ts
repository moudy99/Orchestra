import { currentPointer } from "./install.ts";
import type { PackageManifest } from "./manifest.ts";
import { supports } from "./preflight.ts";
import type { DataPort, Upgrade, UpgradeJournal } from "./upgrade.ts";
import type { HostSnapshot } from "./verify.ts";

export type SuspendReason =
  | "registration-mismatch"
  | "unknown-version"
  | "incompatible-host"
  | "upgrade-incomplete"
  | "recovery-required";
export type RepairAction = "resume-upgrade" | "roll-back" | "update-orchestra";
export type Reopened = Readonly<{
  mode: "ready" | "suspended" | "not-installed";
  version: string | null;
  reasons: readonly SuspendReason[];
  actions: readonly RepairAction[];
  newWork: boolean;
}>;
export type ReopenDeps = Readonly<{
  host: () => Promise<HostSnapshot>;
  journal: Pick<UpgradeJournal, "read">;
  data: Pick<DataPort, "digest">;
  manifest: (version: string) => Promise<PackageManifest | undefined>;
  hash: (text: string) => string;
}>;

export function inProgress(record: Upgrade) {
  return record.stage !== "verified" && record.stage !== "rolled-back";
}

export function canRollBack(record: Upgrade, digest: string) {
  if (record.stage === "rolled-back" || record.newerWrites) return false;
  return record.dataDigest === null || record.dataDigest === digest;
}

function recoveryActions(record: Upgrade | undefined, digest: string): RepairAction[] {
  if (!record || !inProgress(record)) return [];
  return canRollBack(record, digest) ? ["resume-upgrade", "roll-back"] : ["resume-upgrade"];
}

export async function reopen(deps: ReopenDeps, registrationId: string): Promise<Reopened> {
  const host = await deps.host();
  const record = await deps.journal.read();
  const mine = host.registrations.filter((r) => r.registrationId === registrationId);
  if (!mine.length && !record)
    return { mode: "not-installed", version: null, reasons: [], actions: [], newWork: false };
  const active = mine.filter((r) => r.active);
  const version = active.length === 1 ? active[0].version : null;
  const reasons: SuspendReason[] = [];
  if (version === null || host.files[currentPointer] !== deps.hash(version))
    reasons.push("registration-mismatch");
  const manifest = version === null ? undefined : await deps.manifest(version);
  if (version !== null && !manifest) reasons.push("unknown-version");
  if (manifest && !supports(manifest, host)) reasons.push("incompatible-host");
  if (record?.stage === "recovery-required") reasons.push("recovery-required");
  else if (record && inProgress(record)) reasons.push("upgrade-incomplete");
  const actions = recoveryActions(record, await deps.data.digest());
  if (reasons.includes("incompatible-host")) actions.push("update-orchestra");
  const ready = reasons.length === 0;
  return { mode: ready ? "ready" : "suspended", version, reasons, actions, newWork: ready };
}
