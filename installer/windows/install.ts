import { checkManifest, ownedPath, type PackageManifest } from "./manifest.ts";
import {
  checkCompatibility,
  hostChanges,
  report,
  type CompatibilityReport,
  type HostSnapshot,
  type Payload,
} from "./verify.ts";

export type InstallStep = "staged" | "registered" | "activated";
export type InstallDeps = Readonly<{
  host: () => Promise<HostSnapshot>;
  write: (path: string, text: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
  register: (registrationId: string, version: string) => Promise<void>;
  activate: (registrationId: string) => Promise<void>;
  selfTest: (manifest: PackageManifest) => Promise<boolean>;
  record: (registrationId: string, step: InstallStep) => Promise<void>;
  hash: (text: string) => string;
}>;
export type Installed =
  | Readonly<{ ok: true; report: CompatibilityReport; registrationId: string; reused: boolean }>
  | Readonly<{ ok: false; report: CompatibilityReport; changes?: readonly string[] }>;

async function stage(
  deps: InstallDeps,
  manifest: PackageManifest,
  payload: Payload,
  host: HostSnapshot,
) {
  const created: string[] = [];
  for (const path of Object.keys(manifest.payloadDigests).sort()) {
    if (!ownedPath(path)) throw new Error("Refusing to write outside the Orchestra root");
    const text = payload.files[path];
    if (host.files[path] === deps.hash(text)) continue;
    if (!Object.hasOwn(host.files, path)) created.push(path);
    await deps.write(path, text);
  }
  await deps.record(manifest.registrationId, "staged");
  return created;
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
  const compatibility = checkCompatibility(manifest, payload, before, deps.hash);
  if (!compatibility.ok) return { ok: false, report: compatibility };
  const created = await stage(deps, manifest, payload, before);
  if (!(await deps.selfTest(manifest))) {
    for (const path of created) await deps.remove(path);
    return { ok: false, report: report(before, manifest.version, ["self-test-failed"]) };
  }
  const { registrationId, version } = manifest;
  const existing = before.registrations.find((r) => r.registrationId === registrationId);
  if (!existing) await deps.register(registrationId, version);
  await deps.record(registrationId, "registered");
  if (!existing?.active) await deps.activate(registrationId);
  await deps.record(registrationId, "activated");
  const changes = hostChanges(before, await deps.host(), registrationId);
  if (changes.length)
    return { ok: false, report: report(before, version, ["host-changed"]), changes };
  return { ok: true, report: compatibility, registrationId, reused: !!existing };
}
