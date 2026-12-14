import {
  installedIntact,
  select,
  stage,
  stagedPath,
  verifyStaged,
  type InstallDeps,
} from "./install.ts";
import { canonicalJSON, checkManifest, type HostPair, type PackageManifest } from "./manifest.ts";
import {
  hostPair,
  quiesce,
  supports,
  unsettledWriter,
  withLifecycle,
  type LifecycleDeps,
} from "./preflight.ts";
import { canRollBack, inProgress } from "./repair.ts";
import {
  checkCompatibility,
  hostDrift,
  type HostSnapshot,
  type Payload,
  type StopReason,
} from "./verify.ts";

export type UpgradeStage =
  | "detected"
  | "staged"
  | "quiesced"
  | "backed-up"
  | "migrated"
  | "activated"
  | "verified"
  | "recovery-required"
  | "rolling-back"
  | "rolled-back";
export type ReportDigest = Readonly<{ reportId: string; digest: string }>;
export type Migration = Readonly<{ from: number; to: number }>;
export type MigrationReceipt = Readonly<{ schemaVersion: number; before: string; digest: string }>;
export type Snapshot = Readonly<{
  backupRef: string;
  schemaVersion: number;
  digest: string;
  reports: readonly ReportDigest[];
}>;
export type Upgrade = Readonly<{
  registrationId: string;
  oldVersion: string;
  newVersion: string;
  manifestDigest: string;
  planDigest: string;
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
  backup: () => Promise<Snapshot>;
  openBackup: (
    backupRef: string,
  ) => Promise<Readonly<{ schemaVersion: number; digest: string }> | undefined>;
  restore: (backupRef: string, expectedDigest: string) => Promise<"restored" | "changed">;
  migrate: (migration: Migration) => Promise<MigrationReceipt>;
  receipt: (schemaVersion: number) => Promise<MigrationReceipt | undefined>;
}>;
export type UpgradeJournal = Readonly<{
  read: () => Promise<Upgrade | undefined>;
  write: (record: Upgrade) => Promise<void>;
}>;
export type ManifestStore = Readonly<{
  read: (version: string) => Promise<PackageManifest | undefined>;
  list: () => Promise<readonly PackageManifest[]>;
}>;
export type UpgradeDeps = InstallDeps &
  LifecycleDeps &
  Readonly<{ data: DataPort; journal: UpgradeJournal; manifests: ManifestStore }>;
export type UpgradeRequest = Readonly<{
  manifest: unknown;
  payload: Payload;
  migrations: readonly Migration[];
  targetSchema: number;
  holder: string;
}>;
export type UpgradeRefusal =
  | StopReason
  | "invalid-request"
  | "locked"
  | "not-installed"
  | "same-version"
  | "upgrade-in-progress"
  | "request-mismatch"
  | "rollback-in-progress"
  | "uncertain-writer"
  | "backup-unverified"
  | "migration-gap"
  | "payload-damaged"
  | "verification-failed"
  | "newer-writes"
  | "nothing-to-roll-back"
  | "unknown-version";
export type Refused = Readonly<{
  ok: false;
  reason: UpgradeRefusal;
  item?: string;
  upgrade?: Upgrade;
}>;
export type Upgraded = Readonly<{ ok: true; upgrade: Upgrade; replayed: boolean }> | Refused;
type Step = Upgrade | Refused;
type Identity = Pick<Upgrade, "registrationId" | "manifestDigest" | "planDigest">;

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

function identityOf(deps: UpgradeDeps, manifest: PackageManifest, request: UpgradeRequest) {
  const plan = [...request.migrations].sort((a, b) => a.from - b.from || a.to - b.to);
  return {
    registrationId: manifest.registrationId,
    manifestDigest: deps.hash(canonicalJSON(manifest)),
    planDigest: deps.hash(canonicalJSON({ targetSchema: request.targetSchema, plan })),
  };
}

function sameIdentity(record: Upgrade, identity: Identity) {
  return (
    record.registrationId === identity.registrationId &&
    record.manifestDigest === identity.manifestDigest &&
    record.planDigest === identity.planDigest
  );
}

function resumable(prior: Upgrade | undefined, identity: Identity, version: string): Step | null {
  if (!prior || prior.stage === "verified" || prior.stage === "rolled-back") return null;
  if (prior.stage === "rolling-back")
    return refuse("rollback-in-progress", prior.oldVersion, prior);
  if (sameIdentity(prior, identity)) return prior;
  if (!inProgress(prior)) return null;
  const reason = prior.newVersion === version ? "request-mismatch" : "upgrade-in-progress";
  return refuse(reason, prior.newVersion, prior);
}

async function detect(
  deps: UpgradeDeps,
  manifest: PackageManifest,
  request: UpgradeRequest,
  host: HostSnapshot,
): Promise<Step | Upgraded> {
  const identity = identityOf(deps, manifest, request);
  const prior = await deps.journal.read();
  const resume = resumable(prior, identity, manifest.version);
  if (resume && refused(resume)) return resume;
  const mine = host.registrations.filter((r) => r.registrationId === manifest.registrationId);
  if (!mine.length) return refuse("not-installed");
  if (resume) return resume;
  const current = mine.find((r) => r.active);
  const done = prior?.stage === "verified" && sameIdentity(prior, identity);
  if (done && installedIntact(manifest, host, deps.hash))
    return { ok: true, upgrade: prior, replayed: true };
  if (!current) return refuse("not-installed");
  if (current.version === manifest.version) return refuse("same-version", current.version);
  const record: Upgrade = {
    ...identity,
    oldVersion: current.version,
    newVersion: manifest.version,
    hostPair: hostPair(host),
    schemaVersion: await deps.data.schemaVersion(),
    targetSchema: request.targetSchema,
    backupRef: null,
    backupDigest: null,
    dataDigest: null,
    newerWrites: false,
    reports: [],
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
  const staged = await stage(deps, manifest, payload, host);
  if (!staged) return refuse("payload-mismatch", manifest.version, record);
  if (!(await verifyStaged(deps, manifest, staged.targets))) {
    for (const path of staged.created) await deps.remove(path);
    return refuse("self-test-failed", manifest.version, record);
  }
  await deps.remember(manifest);
  const changes = { hostPair: hostPair(host) };
  if (record.stage !== "detected") return save(deps, record, changes);
  return save(deps, record, { ...changes, stage: "staged" });
}

async function backUp(deps: UpgradeDeps, record: Upgrade): Promise<Step> {
  if (record.backupRef !== null) {
    const opened = await deps.data.openBackup(record.backupRef);
    return opened?.digest === record.backupDigest
      ? record
      : refuse("backup-unverified", record.backupRef, record);
  }
  const snapshot = await deps.data.backup();
  const opened = await deps.data.openBackup(snapshot.backupRef);
  const consistent =
    opened?.schemaVersion === snapshot.schemaVersion && opened.digest === snapshot.digest;
  if (!consistent) return refuse("backup-unverified", snapshot.backupRef, record);
  return save(deps, record, {
    stage: "backed-up",
    backupRef: snapshot.backupRef,
    backupDigest: snapshot.digest,
    dataDigest: snapshot.digest,
    schemaVersion: snapshot.schemaVersion,
    reports: [...snapshot.reports],
  });
}

function adopt(record: Upgrade, receipt: MigrationReceipt): Partial<Upgrade> {
  return {
    schemaVersion: receipt.schemaVersion,
    dataDigest: receipt.digest,
    newerWrites: record.newerWrites || receipt.before !== record.dataDigest,
  };
}

async function reconcile(deps: UpgradeDeps, record: Upgrade, migrations: readonly Migration[]) {
  const actual = await deps.data.schemaVersion();
  if (actual === record.schemaVersion) return record;
  const path = migrationPath(migrations, record.schemaVersion, actual);
  if (!path) return fail(deps, record, "migration-gap", String(actual));
  let current = record;
  for (const migration of path) {
    const receipt = await deps.data.receipt(migration.to);
    if (receipt?.schemaVersion !== migration.to)
      return fail(deps, current, "migration-gap", String(migration.to));
    current = { ...current, ...adopt(current, receipt) };
  }
  return save(deps, current, {});
}

async function migrate(deps: UpgradeDeps, record: Upgrade, migrations: readonly Migration[]) {
  const reconciled = await reconcile(deps, record, migrations);
  if (refused(reconciled)) return reconciled;
  const from = reconciled.schemaVersion;
  const path = migrationPath(migrations, from, reconciled.targetSchema);
  if (!path) return refuse("migration-gap", String(from), reconciled);
  let current = reconciled;
  for (const migration of path) {
    const receipt = await deps.data.migrate(migration);
    if (receipt.schemaVersion !== migration.to)
      return fail(deps, current, "migration-gap", String(receipt.schemaVersion));
    current = await save(deps, current, adopt(current, receipt));
  }
  if (["activated", "recovery-required"].includes(current.stage)) return current;
  return save(deps, current, { stage: "migrated" });
}

async function activate(deps: UpgradeDeps, manifest: PackageManifest, record: Upgrade) {
  const host = await deps.host();
  if (!supports(manifest, host)) return refuse("unsupported-host-pair", undefined, record);
  const live = host.registrations.find(
    (r) => r.registrationId === manifest.registrationId && r.active,
  );
  const changed = live?.version !== manifest.version;
  const newer = changed && (await deps.data.digest()) !== record.dataDigest;
  const noted =
    newer && !record.newerWrites ? await save(deps, record, { newerWrites: true }) : record;
  const { single } = await select(deps, manifest, host);
  if (!single) return fail(deps, noted, "registration-mismatch", manifest.registrationId);
  return save(deps, noted, { stage: "activated", activePayload: manifest.version });
}

async function verify(
  deps: UpgradeDeps,
  manifest: PackageManifest,
  record: Upgrade,
  start: HostSnapshot,
) {
  const host = await deps.host();
  const drift = hostDrift(start, host, manifest.registrationId);
  if (drift.length) return fail(deps, record, "host-changed", drift.join(","));
  if (!installedIntact(manifest, host, deps.hash))
    return fail(deps, record, "payload-damaged", manifest.version);
  const now = new Map((await deps.data.reports()).map((r) => [r.reportId, r.digest]));
  const broken = record.reports.find((r) => now.get(r.reportId) !== r.digest);
  if (broken) return fail(deps, record, "verification-failed", broken.reportId);
  return save(deps, record, { stage: "verified", item: null });
}

async function preflight(deps: UpgradeDeps, manifest: PackageManifest, request: UpgradeRequest) {
  const host = await deps.host();
  const compatibility = checkCompatibility(manifest, request.payload, host, deps.hash);
  if (!compatibility.ok) return refuse(compatibility.reasons[0], compatibility.reasons.join(","));
  const writer = await unsettledWriter(deps);
  if (writer !== undefined) return refuse("uncertain-writer", writer);
  return host;
}

async function proceed(
  deps: UpgradeDeps,
  manifest: PackageManifest,
  request: UpgradeRequest,
): Promise<Upgraded> {
  const start = await preflight(deps, manifest, request);
  if ("ok" in start) return start;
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
  const verified = await verify(deps, manifest, active, start);
  if (refused(verified)) return verified;
  return { ok: true, upgrade: verified, replayed: false };
}

function validRequest(request: UpgradeRequest) {
  const schema = (n: unknown) => Number.isSafeInteger(n) && (n as number) > 0;
  return (
    schema(request.targetSchema) &&
    Array.isArray(request.migrations) &&
    request.migrations.every((m) => schema(m.from) && schema(m.to) && m.to > m.from)
  );
}

export async function upgrade(deps: UpgradeDeps, request: UpgradeRequest): Promise<Upgraded> {
  const checked = checkManifest(request.manifest);
  if (!checked.ok) return refuse("invalid-manifest");
  if (!validRequest(request)) return refuse("invalid-request");
  const { manifest } = checked;
  return withLifecycle(deps, request.holder, () => proceed(deps, manifest, request), locked);
}

async function restoreData(deps: UpgradeDeps, record: Upgrade): Promise<Step> {
  const digest = await deps.data.digest();
  if (!canRollBack(record, digest)) return refuse("newer-writes", record.newVersion, record);
  const rolling =
    record.stage === "rolling-back" ? record : await save(deps, record, { stage: "rolling-back" });
  if (rolling.backupRef === null || rolling.dataDigest === null) return rolling;
  if (digest !== rolling.backupDigest) {
    const outcome = await deps.data.restore(rolling.backupRef, rolling.dataDigest);
    if (outcome === "changed") {
      const next = await save(deps, rolling, { stage: "recovery-required", newerWrites: true });
      return refuse("newer-writes", rolling.newVersion, next);
    }
  }
  if ((await deps.data.digest()) !== rolling.backupDigest)
    return fail(deps, rolling, "backup-unverified", rolling.backupRef);
  return rolling;
}

async function restoreOld(deps: UpgradeDeps, manifest: PackageManifest, record: Upgrade) {
  const host = await deps.host();
  if (!supports(manifest, host)) return refuse("unsupported-host-pair", manifest.version, record);
  const targets = Object.keys(manifest.payloadDigests).map((path) => ({
    path,
    target: stagedPath(manifest.version, path),
  }));
  if (!(await verifyStaged(deps, manifest, targets)))
    return refuse("payload-damaged", manifest.version, record);
  const quiet = await quiesce(deps);
  if (!quiet.ok) return refuse(quiet.reason, quiet.item, record);
  const restored = await restoreData(deps, record);
  if (refused(restored)) return restored;
  const { single } = await select(deps, manifest, await deps.host());
  if (!single) return fail(deps, restored, "registration-mismatch", manifest.registrationId);
  const upgrade = await save(deps, restored, {
    stage: "rolled-back",
    activePayload: manifest.version,
    schemaVersion: await deps.data.schemaVersion(),
    item: null,
  });
  return { ok: true, upgrade, replayed: false } as const;
}

export async function rollback(
  deps: UpgradeDeps,
  request: Readonly<{ holder: string }>,
): Promise<Upgraded> {
  return withLifecycle(
    deps,
    request.holder,
    async () => {
      const record = await deps.journal.read();
      if (!record || record.stage === "rolled-back") return refuse("nothing-to-roll-back");
      const manifest = await deps.manifests.read(record.oldVersion);
      if (manifest?.registrationId !== record.registrationId)
        return refuse("unknown-version", record.oldVersion, record);
      return restoreOld(deps, manifest, record);
    },
    locked,
  );
}
