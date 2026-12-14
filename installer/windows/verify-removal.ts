import { pathIdentity } from "./manifest.ts";
import { hostDrift, type HostSnapshot } from "./verify.ts";

export type EvidenceItem = Readonly<{ evidenceId: string; digest: string }>;
export type RemovalInput = Readonly<{
  baseline: HostSnapshot;
  after: HostSnapshot;
  registrationId: string;
  ownedPaths: readonly string[];
  retained: readonly EvidenceItem[];
  evidenceAfter: readonly EvidenceItem[];
}>;
export type RemovalCheck = Readonly<{
  clean: boolean;
  changes: readonly string[];
  registrations: number;
  ownedLeft: readonly string[];
  unreadableReports: readonly string[];
}>;

export function verifyRemoval(input: RemovalInput): RemovalCheck {
  const { baseline, after, registrationId } = input;
  const changes = hostDrift(baseline, after, registrationId);
  const registrations = after.registrations.filter(
    (r) => r.registrationId === registrationId,
  ).length;
  const present = new Set(Object.keys(after.files).map(pathIdentity));
  const ownedLeft = input.ownedPaths.filter((path) => present.has(pathIdentity(path))).sort();
  const readable = new Map(input.evidenceAfter.map((e) => [e.evidenceId, e.digest]));
  const unreadableReports = input.retained
    .filter((e) => readable.get(e.evidenceId) !== e.digest)
    .map((e) => e.evidenceId);
  const clean =
    !changes.length && registrations === 0 && !ownedLeft.length && !unreadableReports.length;
  return { clean, changes, registrations, ownedLeft, unreadableReports };
}
