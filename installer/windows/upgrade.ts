import { select, stage, stagedPath, verifyStaged, type InstallDeps } from "./install.ts";
import { checkManifest, type HostPair, type PackageManifest } from "./manifest.ts";
import { hostPair, quiesce, withLifecycle, type LifecycleDeps } from "./preflight.ts";
import { canRollBack, inProgress } from "./repair.ts";
import { checkCompatibility, hostDrift, type HostSnapshot, type Payload } from "./verify.ts";

export type UpgradeStage =
  | "detected"
  | "staged"
  | "quiesced"
  | "backed-up"
  | "migrated"
  | "activated"
  | "verified"
  | "recovery-required"
  | "rolled-back";
export type ReportDigest = Readonly<{ reportId: string; digest: string }>;
export type Migration = Readonly<{ from: number; to: number }>;
export type Upgrade = Readonly<{
  oldVersion: string;
  newVersion: string;
  hostPair: HostPair;
  schemaVersion: number;
  targetSchema: number;
  backupRef: string | null;
  backupDigest: string | null;
  dataDigest: string | null;
  newerWrites: boolean;
  reports: readonly ReportDigest[];
  stage: UpgradeStage;
  activePayload: string;
  item: string | null;
}>;
export type DataPort = Readonly<{
  schemaVersion: () => Promise<number>;
  digest: () => Promise<string>;
  reports: () => Promise<readonly ReportDigest[]>;
  backup: () => Promise<string>;
  openBackup: (
    backupRef: string,
  ) => Promise<Readonly<{ schemaVersion: number; digest: string }> | undefined>;
  restore: (backupRef: string) => Promise<void>;
  migrate: (migration: Migration) => Promise<void>;
}>;
export type UpgradeJournal = Readonly<{
  read: () => Promise<Upgrade | undefined>;
  write: (record: Upgrade) => Promise<void>;
}>;
export type UpgradeDeps = InstallDeps &
  LifecycleDeps &
  Readonly<{ data: DataPort; journal: UpgradeJournal }>;
export type UpgradeRequest = Readonly<{
  manifest: unknown;
  payload: Payload;
  migrations: readonly Migration[];
  targetSchema: number;
  holder: string;
}>;
export type UpgradeRefusal =
  | "invalid-manifest"
  | "locked"
  | "not-installed"
  | "same-version"
  | "upgrade-in-progress"
  | "unsupported-host"
  | "payload-mismatch"
  | "self-test-failed"
  | "uncertain-writer"
  | "backup-unverified"
  | "migration-gap"
  | "registration-mismatch"
  | "host-changed"
  | "verification-failed"
  | "newer-writes"
  | "nothing-to-roll-back";
export type Refused = Readonly<{
  ok: false;
  reason: UpgradeRefusal;
  item?: string;
  upgrade?: Upgrade;
}>;
export type Upgraded = Readonly<{ ok: true; upgrade: Upgrade; replayed: boolean }> | Refused;
type Step = Upgrade | Refused;

const locked: Refused = { ok: false, reason: "locked" };

function refuse(reason: UpgradeRefusal, item?: string, upgrade?: Upgrade): Refused {
  return {
    ok: false,
    reason,
    ...(item === undefined ? {} : { item }),
    ...(upgrade && { upgrade }),
  };
}

function refused(step: Step): step is Refused {
  return "ok" in step;
}

async function save(deps: UpgradeDeps, record: Upgrade, changes: Partial<Upgrade>) {
  const next = { ...record, ...changes };
  await deps.journal.write(next);
  return next;
}

async function fail(deps: UpgradeDeps, record: Upgrade, reason: UpgradeRefusal, item: string) {
  const next = await save(deps, record, { stage: "recovery-required", item });
  return refuse(reason, item, next);
}

export function migrationPath(migrations: readonly Migration[], from: number, to: number) {
  const path: Migration[] = [];
  for (let at = from; at !== to;) {
    const next = migrations.find((m) => m.from === at && m.to > at && m.to <= to);
    if (!next) return undefined;
    path.push(next);
    at = next.to;
  }
  return path;
}

async function detect(
  deps: UpgradeDeps,
  manifest: PackageManifest,
  request: UpgradeRequest,
  host: HostSnapshot,
): Promise<Step | Upgraded> {
  const prior = await deps.journal.read();
  if (prior && inProgress(prior)) {
    if (prior.newVersion === manifest.version) return prior;
    return refuse("upgrade-in-progress", prior.newVersion, prior);
  }
  const current = host.registrations.find(
    (r) => r.registrationId === manifest.registrationId && r.active,
  );
  const replayed = prior?.stage === "verified" && prior.newVersion === manifest.version;
  if (replayed && current?.version === manifest.version)
    return { ok: true, upgrade: prior, replayed: true };
  if (!current) return refuse("not-installed");
  if (current.version === manifest.version) return refuse("same-version", current.version);
  const record: Upgrade = {
    oldVersion: current.version,
    newVersion: manifest.version,
    hostPair: hostPair(host),
    schemaVersion: await deps.data.schemaVersion(),
    targetSchema: request.targetSchema,
    backupRef: null,
    backupDigest: null,
    dataDigest: null,
    newerWrites: false,
    reports: [...(await deps.data.reports())],
    stage: "detected",
    activePayload: current.version,
    item: null,
  };
  await deps.journal.write(record);
  return record;
}

async function stageNew(
  deps: UpgradeDeps,
  manifest: PackageManifest,
  payload: Payload,
  record: Upgrade,
): Promise<Step> {
  const host = await deps.host();
  const compatibility = checkCompatibility(manifest, payload, host, deps.hash);
  if (!compatibility.ok) {
    const reason = compatibility.reasons.includes("payload-mismatch")
      ? "payload-mismatch"
      : "unsupported-host";
    return refuse(reason, compatibility.reasons.join(","), record);
  }
  const staged = await stage(deps, manifest, payload, host);
  if (!staged) return refuse("payload-mismatch", manifest.version, record);
  if (!(await verifyStaged(deps, manifest, staged.targets))) {
    for (const path of staged.created) await deps.remove(path);
    return refuse("self-test-failed", manifest.version, record);
  }
  if (record.stage !== "detected") return save(deps, record, { hostPair: hostPair(host) });
  return save(deps, record, { stage: "staged", hostPair: hostPair(host) });
}

async function noteWrites(deps: UpgradeDeps, record: Upgrade) {
  if (record.newerWrites || (await deps.data.digest()) === record.dataDigest) return record;
  return save(deps, record, { newerWrites: true });
}

async function backUp(deps: UpgradeDeps, record: Upgrade): Promise<Step> {
  if (record.backupRef !== null) {
    const opened = await deps.data.openBackup(record.backupRef);
    return opened?.digest === record.backupDigest
      ? record
      : refuse("backup-unverified", record.backupRef, record);
  }
  const schemaVersion = await deps.data.schemaVersion();
  const digest = await deps.data.digest();
  const backupRef = await deps.data.backup();
  const opened = await deps.data.openBackup(backupRef);
  const consistent = opened?.schemaVersion === schemaVersion && opened.digest === digest;
  if (!consistent || (await deps.data.digest()) !== digest)
    return refuse("backup-unverified", backupRef, record);
  return save(deps, record, {
    stage: "backed-up",
    backupRef,
    backupDigest: digest,
    dataDigest: digest,
    schemaVersion,
  });
}

async function migrate(deps: UpgradeDeps, record: Upgrade, migrations: readonly Migration[]) {
  const from = await deps.data.schemaVersion();
  const path = migrationPath(migrations, from, record.targetSchema);
  if (!path) return refuse("migration-gap", String(from), record);
  let current = path.length ? await noteWrites(deps, record) : record;
  for (const migration of path) {
    await deps.data.migrate(migration);
    const reached = await deps.data.schemaVersion();
    if (reached !== migration.to) return fail(deps, current, "migration-gap", String(reached));
    current = await save(deps, current, {
      schemaVersion: reached,
      dataDigest: await deps.data.digest(),
    });
  }
  if (["activated", "recovery-required"].includes(current.stage)) return current;
  return save(deps, current, { stage: "migrated" });
}

async function activate(deps: UpgradeDeps, manifest: PackageManifest, record: Upgrade) {
  const host = await deps.host();
  const live = host.registrations.find(
    (r) => r.registrationId === manifest.registrationId && r.active,
  );
  const noted = live?.version === manifest.version ? record : await noteWrites(deps, record);
  const { single } = await select(deps, manifest, host);
  if (!single) return fail(deps, noted, "registration-mismatch", manifest.registrationId);
  return save(deps, noted, { stage: "activated", activePayload: manifest.version });
}

async function verify(deps: UpgradeDeps, record: Upgrade, start: HostSnapshot, id: string) {
  const drift = hostDrift(start, await deps.host(), id);
  if (drift.length) return fail(deps, record, "host-changed", drift.join(","));
  const now = new Map((await deps.data.reports()).map((r) => [r.reportId, r.digest]));
  const broken = record.reports.find((r) => now.get(r.reportId) !== r.digest);
  if (broken) return fail(deps, record, "verification-failed", broken.reportId);
  return save(deps, record, { stage: "verified", item: null });
}

async function proceed(
  deps: UpgradeDeps,
  manifest: PackageManifest,
  request: UpgradeRequest,
): Promise<Upgraded> {
  const start = await deps.host();
  const detected = await detect(deps, manifest, request, start);
  if ("ok" in detected) return detected;
  const staged = await stageNew(deps, manifest, request.payload, detected);
  if (refused(staged)) return staged;
  const quiet = await quiesce(deps);
  if (!quiet.ok) return refuse(quiet.reason, quiet.item, staged);
  const ready = ["detected", "staged"].includes(staged.stage)
    ? await save(deps, staged, { stage: "quiesced" })
    : staged;
  const backed = await backUp(deps, ready);
  if (refused(backed)) return backed;
  const migrated = await migrate(deps, backed, request.migrations);
  if (refused(migrated)) return migrated;
  const active = await activate(deps, manifest, migrated);
  if (refused(active)) return active;
  const verified = await verify(deps, active, start, manifest.registrationId);
  if (refused(verified)) return verified;
  return { ok: true, upgrade: verified, replayed: false };
}

export async function upgrade(deps: UpgradeDeps, request: UpgradeRequest): Promise<Upgraded> {
  const checked = checkManifest(request.manifest);
  if (!checked.ok) return refuse("invalid-manifest");
  const { manifest } = checked;
  return withLifecycle(deps, request.holder, () => proceed(deps, manifest, request), locked);
}

async function restoreOld(deps: UpgradeDeps, manifest: PackageManifest, record: Upgrade) {
  const quiet = await quiesce(deps);
  if (!quiet.ok) return refuse(quiet.reason, quiet.item, record);
  if (!canRollBack(record, await deps.data.digest()))
    return refuse("newer-writes", record.newVersion, record);
  if (record.backupRef !== null) {
    await deps.data.restore(record.backupRef);
    if ((await deps.data.digest()) !== record.backupDigest)
      return fail(deps, record, "backup-unverified", record.backupRef);
  }
  const targets = Object.keys(manifest.payloadDigests).map((path) => ({
    path,
    target: stagedPath(manifest.version, path),
  }));
  if (!(await verifyStaged(deps, manifest, targets)))
    return fail(deps, record, "self-test-failed", manifest.version);
  const { single } = await select(deps, manifest, await deps.host());
  if (!single) return fail(deps, record, "registration-mismatch", manifest.registrationId);
  const upgrade = await save(deps, record, {
    stage: "rolled-back",
    activePayload: manifest.version,
    schemaVersion: await deps.data.schemaVersion(),
    dataDigest: await deps.data.digest(),
    item: null,
  });
  return { ok: true, upgrade, replayed: false } as const;
}

export async function rollback(
  deps: UpgradeDeps,
  request: Readonly<{ manifest: unknown; holder: string }>,
): Promise<Upgraded> {
  const checked = checkManifest(request.manifest);
  if (!checked.ok) return refuse("invalid-manifest");
  const { manifest } = checked;
  return withLifecycle(
    deps,
    request.holder,
    async () => {
      const record = await deps.journal.read();
      if (!record || record.stage === "rolled-back") return refuse("nothing-to-roll-back");
      if (record.oldVersion !== manifest.version) return refuse("invalid-manifest");
      return restoreOld(deps, manifest, record);
    },
    locked,
  );
}
