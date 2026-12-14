export type RunRecord = Readonly<{
  runId: string;
  version: number;
  active: boolean;
  removed: boolean;
}>;
export type OwnedRecord = Readonly<{
  artifactId: string;
  ownerRunId: string;
  consumers: readonly string[];
  location: "owned" | "redirected" | "outside";
}>;
export type Inventory = Readonly<{
  runs: readonly RunRecord[];
  records: readonly OwnedRecord[];
}>;
export type RetainReason = "active" | "shared" | "not-owned" | "unknown-run";
export type Retained = Readonly<{ id: string; reason: RetainReason }>;
export type Partition = Readonly<{
  runIds: readonly string[];
  expectedVersions: Readonly<Record<string, number>>;
  exclusiveIds: readonly string[];
  retained: readonly Retained[];
}>;

function retainReason(
  record: OwnedRecord,
  selected: ReadonlySet<string>,
  runs: ReadonlyMap<string, RunRecord>,
): RetainReason | undefined {
  if (record.location !== "owned") return "not-owned";
  const survivors = record.consumers.filter((id) => !selected.has(id) && !runs.get(id)?.removed);
  return survivors.length > 0 ? "shared" : undefined;
}

export function partition(inventory: Inventory, runIds: readonly string[]): Partition {
  const runs = new Map(inventory.runs.map((r) => [r.runId, r]));
  const chosen = [...new Set(runIds)].sort();
  const retained: Retained[] = [];
  const eligible = new Set<string>();
  for (const runId of chosen) {
    const run = runs.get(runId);
    if (!run || run.removed) retained.push({ id: runId, reason: "unknown-run" });
    else if (run.active) retained.push({ id: runId, reason: "active" });
    else eligible.add(runId);
  }
  const exclusiveIds: string[] = [];
  for (const record of inventory.records) {
    if (!eligible.has(record.ownerRunId)) continue;
    const reason = retainReason(record, eligible, runs);
    if (reason) retained.push({ id: record.artifactId, reason });
    else exclusiveIds.push(record.artifactId);
  }
  const expectedVersions = Object.fromEntries(
    [...eligible].map((id) => [id, runs.get(id)?.version ?? 0]),
  );
  return { runIds: [...eligible], expectedVersions, exclusiveIds: exclusiveIds.sort(), retained };
}
