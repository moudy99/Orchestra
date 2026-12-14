import { currentPointer, payloadIntact } from "./install.ts";
import { supports } from "./preflight.ts";
import type { DataPort, ManifestStore, Upgrade, UpgradeJournal } from "./upgrade.ts";
import type { HostSnapshot } from "./verify.ts";

export type SuspendReason =
  | "registration-mismatch"
  | "unknown-version"
  | "incompatible-host"
  | "payload-damaged"
  | "upgrade-incomplete"
  | "rollback-incomplete"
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
  manifests: Pick<ManifestStore, "read">;
  hash: (text: string) => string;
}>;

const untouched = new Set(["detected", "staged", "quiesced", "verified", "rolled-back"]);

export function inProgress(record: Upgrade) {
  return !untouched.has(record.stage);
}

export function canRollBack(record: Upgrade, digest: string) {
  if (record.stage === "rolled-back" || record.newerWrites) return false;
  if (record.dataDigest === null) return true;
  if (record.stage === "rolling-back" && digest === record.backupDigest) return true;
  return digest === record.dataDigest;
}

function recoveryActions(record: Upgrade | undefined, digest: string): RepairAction[] {
  if (!record || !inProgress(record)) return [];
  const rollback = canRollBack(record, digest);
  if (record.stage === "rolling-back") return rollback ? ["roll-back"] : [];
  return rollback ? ["resume-upgrade", "roll-back"] : ["resume-upgrade"];
}

function upgradeReason(record: Upgrade | undefined): SuspendReason | undefined {
  if (!record || !inProgress(record)) return undefined;
  if (record.stage === "recovery-required") return "recovery-required";
  return record.stage === "rolling-back" ? "rollback-incomplete" : "upgrade-incomplete";
}

export async function reopen(deps: ReopenDeps, registrationId: string): Promise<Reopened> {
  const host = await deps.host();
  const mine = host.registrations.filter((r) => r.registrationId === registrationId);
  if (!mine.length)
    return { mode: "not-installed", version: null, reasons: [], actions: [], newWork: false };
  const record = await deps.journal.read();
  const active = mine.filter((r) => r.active);
  const version = active.length === 1 ? active[0].version : null;
  const reasons: SuspendReason[] = [];
  if (version === null || host.files[currentPointer] !== deps.hash(version))
    reasons.push("registration-mismatch");
  const manifest = version === null ? undefined : await deps.manifests.read(version);
  if (version !== null && manifest?.registrationId !== registrationId)
    reasons.push("unknown-version");
  if (manifest && !supports(manifest, host)) reasons.push("incompatible-host");
  if (manifest && !payloadIntact(manifest, host.files)) reasons.push("payload-damaged");
  const pending = upgradeReason(record);
  if (pending) reasons.push(pending);
  const actions = recoveryActions(record, await deps.data.digest());
  if (reasons.includes("incompatible-host")) actions.push("update-orchestra");
  const ready = reasons.length === 0;
  return { mode: ready ? "ready" : "suspended", version, reasons, actions, newWork: ready };
}
