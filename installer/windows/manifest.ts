export type Architecture = "x64" | "arm64";
export type ManifestArchitecture = Architecture | "universal";
export type HostPair = Readonly<{ desktop: string; server: string }>;
export type PackageManifest = Readonly<{
  protocol: 1;
  version: string;
  architecture: ManifestArchitecture;
  registrationId: string;
  ownedPaths: readonly string[];
  payloadDigests: Readonly<Record<string, string>>;
  hostPolicy?: "thread-reader";
  hostPairs: readonly HostPair[];
}>;
export type ManifestIssue = Readonly<{ code: string; path: string }>;
export type ManifestCheck =
  | Readonly<{ ok: true; manifest: PackageManifest }>
  | Readonly<{ ok: false; issues: readonly ManifestIssue[] }>;

export const orchestraRoot = "Orchestra";
const fields = [
  "protocol",
  "version",
  "architecture",
  "registrationId",
  "ownedPaths",
  "payloadDigests",
  "hostPolicy",
  "hostPairs",
];
const semver = /^\d+\.\d+\.\d+$/;
const release = /^\d+\.\d+\.\d+(-dev\.\d+)?$/;
const identifier = /^orchestra\.[a-z0-9-]{1,64}$/;
const digest = /^sha256:[0-9a-f]{64}$/;
const segment = /^[A-Za-z0-9._-]{1,64}$/;
const reserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

function validSegment(part: string) {
  return segment.test(part) && !part.endsWith(".") && !reserved.test(part);
}

export function ownedPath(path: string): boolean {
  const parts = path.split("/");
  return parts[0] === orchestraRoot && parts.length > 1 && parts.every(validSegment);
}

export function pathIdentity(path: string) {
  return path.toLowerCase();
}

export function architectureFits(
  manifest: Pick<PackageManifest, "architecture">,
  architecture: Architecture,
) {
  return manifest.architecture === "universal" || manifest.architecture === architecture;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function strings(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

function pairsOf(value: unknown): value is readonly HostPair[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (p) => isRecord(p) && semver.test(String(p.desktop)) && semver.test(String(p.server)),
    )
  );
}

function pathIssues(m: Record<string, unknown>): ManifestIssue[] {
  const issues: ManifestIssue[] = [];
  const owned = strings(m.ownedPaths) ? m.ownedPaths : [];
  if (!strings(m.ownedPaths) || owned.length === 0)
    issues.push({ code: "invalid", path: "/ownedPaths" });
  owned.forEach((p, i) => {
    if (!ownedPath(p)) issues.push({ code: "outside-root", path: "/ownedPaths/" + i });
  });
  if (new Set(owned.map(pathIdentity)).size !== owned.length)
    issues.push({ code: "duplicate", path: "/ownedPaths" });
  const payload = isRecord(m.payloadDigests) ? m.payloadDigests : undefined;
  if (!payload) return [...issues, { code: "invalid", path: "/payloadDigests" }];
  const keys = Object.keys(payload);
  if (keys.length !== owned.length || owned.some((p) => !Object.hasOwn(payload, p)))
    issues.push({ code: "payload-paths", path: "/payloadDigests" });
  for (const [path, value] of Object.entries(payload)) {
    if (!owned.includes(path)) issues.push({ code: "unowned-payload", path: "/payloadDigests" });
    if (typeof value !== "string" || !digest.test(value))
      issues.push({ code: "invalid-digest", path: "/payloadDigests" });
  }
  return issues;
}

function sortedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedKeys);
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortedKeys(value[key])]),
  );
}

export function canonicalJSON(value: unknown) {
  return JSON.stringify(sortedKeys(value));
}

export function checkManifest(value: unknown): ManifestCheck {
  if (!isRecord(value)) return { ok: false, issues: [{ code: "invalid", path: "" }] };
  const issues: ManifestIssue[] = Object.keys(value)
    .filter((key) => !fields.includes(key))
    .map((key) => ({ code: "unknown-field", path: "/" + key }));
  if (value.protocol !== 1) issues.push({ code: "unsupported-protocol", path: "/protocol" });
  if (typeof value.version !== "string" || !release.test(value.version))
    issues.push({ code: "invalid", path: "/version" });
  if (
    value.architecture !== "x64" &&
    value.architecture !== "arm64" &&
    value.architecture !== "universal"
  )
    issues.push({ code: "unsupported-architecture", path: "/architecture" });
  if (typeof value.registrationId !== "string" || !identifier.test(value.registrationId))
    issues.push({ code: "invalid", path: "/registrationId" });
  if (value.hostPolicy === "thread-reader") {
    if (!Array.isArray(value.hostPairs) || value.hostPairs.length !== 0)
      issues.push({ code: "invalid", path: "/hostPairs" });
  } else {
    if ("hostPolicy" in value) issues.push({ code: "invalid", path: "/hostPolicy" });
    if (!pairsOf(value.hostPairs)) issues.push({ code: "invalid", path: "/hostPairs" });
  }
  issues.push(...pathIssues(value));
  if (issues.length) return { ok: false, issues };
  return { ok: true, manifest: structuredClone(value) as PackageManifest };
}
