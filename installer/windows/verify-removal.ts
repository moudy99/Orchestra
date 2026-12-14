import { dataRoot, under } from "./inventory.ts";
import { orchestraRoot } from "./manifest.ts";
import { hostDrift, type HostSnapshot } from "./verify.ts";

export type RemovalCheck = Readonly<{
  clean: boolean;
  changes: readonly string[];
  registrations: number;
  leftovers: readonly string[];
  unreadableReports: readonly string[];
}>;

export function verifyRemoval(
  baseline: HostSnapshot,
  after: HostSnapshot,
  registrationId: string,
  retainedReports: readonly string[],
): RemovalCheck {
  const changes = hostDrift(baseline, after, registrationId);
  const registrations = after.registrations.filter(
    (r) => r.registrationId === registrationId,
  ).length;
  const leftovers = Object.keys(after.files)
    .filter((path) => under(path, orchestraRoot) && !under(path, dataRoot))
    .sort((a, b) => (a < b ? -1 : 1));
  const unreadableReports = retainedReports.filter(
    (path) => !Object.hasOwn(after.files, path) || after.files[path] !== baseline.files[path],
  );
  const clean = !changes.length && registrations === 0 && !unreadableReports.length;
  return { clean, changes, registrations, leftovers, unreadableReports };
}
