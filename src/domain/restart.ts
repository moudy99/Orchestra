import { permissionRank, type Permission, type WorkflowDocument } from "./revision.ts";

export type RunStatus = "running" | "paused" | "completed" | "failed" | "cancelled";
export type RestartMode = "resume" | "retry-assignment" | "rerun-snapshot" | "start-latest";
export type RestartRefusal =
  | "not-paused"
  | "nothing-to-retry"
  | "not-finished"
  | "uncertain-write"
  | "revoked-grant"
  | "snapshot-unavailable"
  | "latest-unavailable";
export type RestartFacts = Readonly<{
  status: RunStatus;
  failed: readonly string[];
  uncertain: readonly string[];
  snapshotMissing: readonly Permission[] | null;
  latestMissing: readonly Permission[] | null;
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

export function missingPermissions(
  required: readonly Permission[],
  available: readonly Permission[],
): readonly Permission[] {
  return required.filter((permission) => !available.includes(permission));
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
  const missing = mode === "start-latest" ? facts.latestMissing : facts.snapshotMissing;
  if (missing === null)
    return mode === "start-latest" ? "latest-unavailable" : "snapshot-unavailable";
  return missing.length > 0 ? "revoked-grant" : undefined;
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
