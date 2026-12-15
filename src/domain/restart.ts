import type { Destination } from "./binding.ts";
import { permissionRank, type Permission, type WorkflowDocument } from "./revision.ts";

export type RunStatus = "running" | "paused" | "completed" | "failed" | "cancelled";
export type RestartMode = "resume" | "retry-assignment" | "rerun-snapshot" | "start-latest";
export type RestartRefusal =
  | "not-paused"
  | "nothing-to-retry"
  | "not-finished"
  | "uncertain-write"
  | "revoked-grant"
  | "provider-unavailable"
  | "snapshot-unavailable"
  | "latest-unavailable";
export type RestartFacts = Readonly<{
  status: RunStatus;
  failed: readonly string[];
  uncertain: readonly string[];
  snapshot: Capability | null;
  latest: Capability | null;
}>;
export type Capability = Readonly<{
  missing: readonly Permission[];
  deniedSlots: readonly string[];
}>;
export type Eligibility =
  | Readonly<{ mode: RestartMode; ok: true }>
  | Readonly<{ mode: RestartMode; ok: false; reason: RestartRefusal }>;

const modes: readonly RestartMode[] = [
  "resume",
  "retry-assignment",
  "rerun-snapshot",
  "start-latest",
];
const finished: readonly RunStatus[] = ["completed", "failed", "cancelled"];

export function requiredPermissions(document: WorkflowDocument): readonly Permission[] {
  const needed = new Set<Permission>(document.roles.map((role) => role.permission));
  for (const asset of document.assets) if (asset.requires) needed.add(asset.requires);
  return [...needed].sort((a, b) => permissionRank[a] - permissionRank[b]);
}

export function checkCapability(
  document: WorkflowDocument,
  permissions: readonly Permission[],
  destinations: readonly Destination[],
): Capability {
  const allowed = (b: Destination) =>
    destinations.some((d) => d.instanceId === b.instanceId && d.model === b.model);
  return {
    missing: requiredPermissions(document).filter((p) => !permissions.includes(p)),
    deniedSlots: Object.entries(document.modelSlots)
      .filter(([, binding]) => binding !== null && !allowed(binding))
      .map(([slot]) => slot)
      .sort(),
  };
}

function lifecycle(mode: RestartMode, facts: RestartFacts): RestartRefusal | undefined {
  if (mode === "resume") return facts.status === "paused" ? undefined : "not-paused";
  if (mode === "retry-assignment")
    return ["paused", "failed"].includes(facts.status) && facts.failed.length > 0
      ? undefined
      : "nothing-to-retry";
  return finished.includes(facts.status) ? undefined : "not-finished";
}

function capability(mode: RestartMode, facts: RestartFacts): RestartRefusal | undefined {
  const found = mode === "start-latest" ? facts.latest : facts.snapshot;
  if (found === null)
    return mode === "start-latest" ? "latest-unavailable" : "snapshot-unavailable";
  if (found.missing.length > 0) return "revoked-grant";
  return found.deniedSlots.length > 0 ? "provider-unavailable" : undefined;
}

export function decideRestart(mode: RestartMode, facts: RestartFacts): Eligibility {
  const reason =
    lifecycle(mode, facts) ??
    (facts.uncertain.length > 0 ? "uncertain-write" : undefined) ??
    capability(mode, facts);
  return reason ? { mode, ok: false, reason } : { mode, ok: true };
}

export function restartOptions(facts: RestartFacts): readonly Eligibility[] {
  return modes.map((mode) => decideRestart(mode, facts));
}
