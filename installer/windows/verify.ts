import {
  architectureFits,
  orchestraRoot,
  type Architecture,
  type PackageManifest,
} from "./manifest.ts";
import { supportsHost } from "./preflight.ts";

export type Registration = Readonly<{ registrationId: string; version: string; active: boolean }>;
export type HostSnapshot = Readonly<{
  desktop: string;
  server: string;
  threadReader?: boolean;
  architecture: Architecture;
  freeBytes: number;
  files: Readonly<Record<string, string>>;
  preferences: Readonly<Record<string, string>>;
  updateChannel: string;
  sessions: readonly string[];
  registrations: readonly Registration[];
  partial?: readonly string[];
}>;
export type Payload = Readonly<{
  signature: "valid" | "invalid" | "missing";
  files: Readonly<Record<string, string>>;
}>;
export type StopReason =
  | "invalid-manifest"
  | "invalid-signature"
  | "unsupported-host-pair"
  | "architecture-mismatch"
  | "payload-mismatch"
  | "insufficient-disk"
  | "self-test-failed"
  | "partial-layout"
  | "registration-mismatch"
  | "host-changed";
export type CompatibilityReport = Readonly<{
  ok: boolean;
  reasons: readonly StopReason[];
  items?: readonly string[];
  version: string | null;
  desktop: string;
  server: string;
  architecture: Architecture;
}>;

export function report(
  host: HostSnapshot,
  version: string | null,
  reasons: readonly StopReason[],
  items: readonly string[] = [],
): CompatibilityReport {
  const { desktop, server, architecture } = host;
  return {
    ok: reasons.length === 0,
    reasons: [...reasons],
    ...(items.length ? { items: [...items] } : {}),
    version,
    desktop,
    server,
    architecture,
  };
}

export function checkCompatibility(
  manifest: PackageManifest,
  payload: Payload,
  host: HostSnapshot,
  hash: (text: string) => string,
): CompatibilityReport {
  const reasons: StopReason[] = [];
  if (payload.signature !== "valid") reasons.push("invalid-signature");
  if (!supportsHost(manifest, host)) reasons.push("unsupported-host-pair");
  if (!architectureFits(manifest, host.architecture)) reasons.push("architecture-mismatch");
  const expected = Object.keys(manifest.payloadDigests).sort();
  const actual = Object.keys(payload.files).sort();
  const matches =
    expected.join("\n") === actual.join("\n") &&
    expected.every((path) => hash(payload.files[path]) === manifest.payloadDigests[path]);
  if (!matches) reasons.push("payload-mismatch");
  const bytes = Object.values(payload.files).reduce((sum, text) => sum + text.length, 0);
  if (bytes > host.freeBytes) reasons.push("insufficient-disk");
  const partial = host.partial ?? [];
  if (partial.length) reasons.push("partial-layout");
  return report(host, manifest.version, reasons, partial);
}

function outsideRoot(files: Readonly<Record<string, string>>) {
  return Object.entries(files)
    .filter(([path]) => path.split("/")[0] !== orchestraRoot)
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

export function hostChanges(
  before: HostSnapshot,
  after: HostSnapshot,
  registrationId: string,
): readonly string[] {
  const changes: string[] = [];
  if (JSON.stringify(outsideRoot(before.files)) !== JSON.stringify(outsideRoot(after.files)))
    changes.push("files");
  const prefs = (h: HostSnapshot) => JSON.stringify(Object.entries(h.preferences).sort());
  if (prefs(before) !== prefs(after)) changes.push("preferences");
  if (before.updateChannel !== after.updateChannel) changes.push("update-channel");
  if (JSON.stringify(before.sessions) !== JSON.stringify(after.sessions)) changes.push("sessions");
  const others = (h: HostSnapshot) =>
    JSON.stringify(h.registrations.filter((r) => r.registrationId !== registrationId));
  if (others(before) !== others(after)) changes.push("registrations");
  return changes;
}

export function hostDrift(before: HostSnapshot, after: HostSnapshot, registrationId: string) {
  const drift = [...hostChanges(before, after, registrationId)];
  if (before.desktop !== after.desktop || before.server !== after.server)
    drift.push("host-version");
  return drift;
}
