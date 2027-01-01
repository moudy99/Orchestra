import { checkManifest, orchestraRoot, ownedPath, type PackageManifest } from "./manifest.ts";
import {
  checkCompatibility,
  hostChanges,
  report,
  type CompatibilityReport,
  type HostSnapshot,
  type Payload,
  type StopReason,
} from "./verify.ts";

export type InstallStep = "staged" | "selected" | "registered" | "activated";
export type InstallDeps = Readonly<{
  host: () => Promise<HostSnapshot>;
  write: (path: string, text: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
  register: (registrationId: string, version: string) => Promise<void>;
  activate: (registrationId: string) => Promise<void>;
  selfTest: (manifest: PackageManifest, stagedRoot: string) => Promise<boolean>;
  remember: (manifest: PackageManifest) => Promise<void>;
  record: (registrationId: string, step: InstallStep) => Promise<void>;
  hash: (text: string) => string;
  ensureModes?: (paths: readonly string[]) => Promise<void>;
}>;
export type Installed =
  | Readonly<{ ok: true; report: CompatibilityReport; registrationId: string; reused: boolean }>
  | Readonly<{ ok: false; report: CompatibilityReport; changes?: readonly string[] }>;

export const currentPointer = orchestraRoot + "/current";

export function stagedRoot(version: string) {
  return orchestraRoot + "/versions/" + version;
}

export function stagedPath(version: string, path: string) {
  return stagedRoot(version) + path.slice(orchestraRoot.length);
}

export async function stage(
  deps: InstallDeps,
  manifest: PackageManifest,
  payload: Payload,
  host: HostSnapshot,
) {
  const targets = Object.keys(manifest.payloadDigests)
    .sort()
    .map((path) => ({ path, target: stagedPath(manifest.version, path) }));
  if (targets.some(({ target }) => !ownedPath(target)))
    throw new Error("Refusing to write outside the Orchestra root");
  const conflict = targets.some(
    ({ path, target }) =>
      Object.hasOwn(host.files, target) && host.files[target] !== manifest.payloadDigests[path],
  );
  if (conflict) return undefined;
  const created: string[] = [];
  const existing: string[] = [];
  for (const { path, target } of targets) {
    if (Object.hasOwn(host.files, target)) {
      existing.push(target);
      continue;
    }
    created.push(target);
    await deps.write(target, payload.files[path]);
  }
  await deps.ensureModes?.(existing);
  await deps.record(manifest.registrationId, "staged");
  return { targets, created };
}

export async function verifyStaged(
  deps: InstallDeps,
  manifest: PackageManifest,
  targets: readonly { path: string; target: string }[],
) {
  const { files } = await deps.host();
  const intact = targets.every(
    ({ path, target }) => files[target] === manifest.payloadDigests[path],
  );
  return intact && (await deps.selfTest(manifest, stagedRoot(manifest.version)));
}

export function payloadIntact(manifest: PackageManifest, files: HostSnapshot["files"]) {
  return Object.entries(manifest.payloadDigests).every(
    ([path, digest]) => files[stagedPath(manifest.version, path)] === digest,
  );
}

export function installedIntact(
  manifest: PackageManifest,
  host: HostSnapshot,
  hash: (text: string) => string,
) {
  const mine = host.registrations.filter((r) => r.registrationId === manifest.registrationId);
  const single = mine.length === 1 && mine[0].active && mine[0].version === manifest.version;
  const pointed = host.files[currentPointer] === hash(manifest.version);
  return single && pointed && payloadIntact(manifest, host.files);
}

export async function select(deps: InstallDeps, manifest: PackageManifest, host: HostSnapshot) {
  const { registrationId, version } = manifest;
  if (host.files[currentPointer] !== deps.hash(version)) await deps.write(currentPointer, version);
  await deps.record(registrationId, "selected");
  const existing = host.registrations.find((r) => r.registrationId === registrationId);
  if (existing?.version !== version) await deps.register(registrationId, version);
  await deps.record(registrationId, "registered");
  if (!existing?.active) await deps.activate(registrationId);
  const after = await deps.host();
  const mine = after.registrations.filter((r) => r.registrationId === registrationId);
  const single = mine.length === 1 && mine[0].active && mine[0].version === version;
  if (single) await deps.record(registrationId, "activated");
  return { after, single, reused: !!existing };
}

export async function install(
  deps: InstallDeps,
  input: unknown,
  payload: Payload,
): Promise<Installed> {
  const before = await deps.host();
  const checked = checkManifest(input);
  if (!checked.ok) return { ok: false, report: report(before, null, ["invalid-manifest"]) };
  const { manifest } = checked;
  const stop = (reasons: StopReason[]) =>
    ({ ok: false, report: report(before, manifest.version, reasons) }) as const;
  const compatibility = checkCompatibility(manifest, payload, before, deps.hash);
  if (!compatibility.ok) return { ok: false, report: compatibility };
  const staged = await stage(deps, manifest, payload, before);
  if (!staged) return stop(["payload-mismatch"]);
  if (!(await verifyStaged(deps, manifest, staged.targets))) {
    for (const path of staged.created) await deps.remove(path);
    return stop(["self-test-failed"]);
  }
  await deps.remember(manifest);
  const { after, single, reused } = await select(deps, manifest, before);
  if (!single) return stop(["registration-mismatch"]);
  const changes = hostChanges(before, after, manifest.registrationId);
  if (changes.length) return { ...stop(["host-changed"]), changes };
  return { ok: true, report: compatibility, registrationId: manifest.registrationId, reused };
}
