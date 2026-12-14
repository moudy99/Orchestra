import { currentPointer, stagedPath } from "./install.ts";
import { orchestraRoot, pathIdentity, type PackageManifest } from "./manifest.ts";
import type { HostSnapshot, Registration } from "./verify.ts";

export const dataRoot = orchestraRoot + "/data";
export type OwnedFile = Readonly<{ path: string; digest: string }>;
export type Inventory = Readonly<{
  registrations: readonly Registration[];
  owned: readonly OwnedFile[];
  modified: readonly string[];
  blocking: readonly string[];
  linked: readonly string[];
  unknown: readonly string[];
  reports: readonly string[];
}>;

export function under(path: string, root: string) {
  const p = pathIdentity(path);
  const r = pathIdentity(root);
  return p === r || p.startsWith(r + "/");
}

function expectedFiles(manifests: readonly PackageManifest[], hash: (text: string) => string) {
  const expected = new Map<string, Set<string>>();
  const add = (path: string, digest: string) =>
    expected.set(pathIdentity(path), (expected.get(pathIdentity(path)) ?? new Set()).add(digest));
  for (const manifest of manifests) {
    add(currentPointer, hash(manifest.version));
    for (const [path, digest] of Object.entries(manifest.payloadDigests))
      add(stagedPath(manifest.version, path), digest);
  }
  return expected;
}

function sorted(values: Iterable<string>) {
  return [...values].sort((a, b) => (a < b ? -1 : 1));
}

export function takeInventory(
  manifests: readonly PackageManifest[],
  host: HostSnapshot,
  links: readonly string[],
  hash: (text: string) => string,
): Inventory {
  const expected = expectedFiles(manifests, hash);
  const linked = sorted(links.filter((link) => under(link, orchestraRoot)));
  const blocking = linked.filter((link) => [...expected.keys()].some((path) => under(path, link)));
  const owned: OwnedFile[] = [];
  const modified: string[] = [];
  const unknown: string[] = [];
  const reports: string[] = [];
  for (const [path, digest] of Object.entries(host.files)) {
    if (!under(path, orchestraRoot)) continue;
    const digests = expected.get(pathIdentity(path));
    if (linked.some((link) => under(path, link))) unknown.push(path);
    else if (under(path, dataRoot)) reports.push(path);
    else if (!digests) unknown.push(path);
    else if (digests.has(digest)) owned.push({ path, digest });
    else modified.push(path);
  }
  const ids = new Set(manifests.map((m) => m.registrationId));
  return {
    registrations: host.registrations.filter((r) => ids.has(r.registrationId)),
    owned: owned.sort((a, b) => (a.path < b.path ? -1 : 1)),
    modified: sorted(modified),
    blocking,
    linked,
    unknown: sorted(unknown),
    reports: sorted(reports),
  };
}
