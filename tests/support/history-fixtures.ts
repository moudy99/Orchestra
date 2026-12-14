import { sha256 } from "../../src/adapters/artifacts/store.ts";
import type { HistoryDeps, RunSummary, SummaryVersion } from "../../src/application/history.ts";
import type { Run } from "../../src/application/start.ts";

export function summary(overrides: Partial<RunSummary> & Pick<RunSummary, "runId">): RunSummary {
  return {
    projectId: "P",
    workflowId: "wf-1",
    revision: 2,
    teamName: "Checkout team",
    initiator: "owner",
    startedAt: 1_000,
    updatedAt: 5_000,
    durationMs: 4_000,
    status: "completed",
    head: "H3",
    roles: ["Planner", "Implementer"],
    cost: "unknown",
    ...overrides,
  };
}

export function historyFixture() {
  const versions: SummaryVersion[] = [];
  const runs = new Map<string, Run>();
  const access = new Map<string, boolean>([
    ["P", true],
    ["Q", true],
  ]);
  let sequence = 0;
  let duringRead: (() => void) | undefined;
  const record = (value: RunSummary) => {
    versions.push({ sequence: ++sequence, summary: structuredClone(value) });
    if (!runs.has(value.runId))
      runs.set(value.runId, {
        runId: value.runId,
        projectId: value.projectId,
        actorId: value.initiator,
        threadId: "T1",
        workflowId: value.workflowId,
        revision: value.revision,
        head: value.head,
        snapshotDigest: "sha256:rev-" + value.revision,
        snapshot: { pinned: value.teamName, revision: value.revision },
        inputRefs: [],
      });
  };
  const deps: HistoryDeps = {
    authorized: async (ctx) => access.get(ctx.projectId) === true && ctx.actorId === "owner",
    versions: async () => {
      duringRead?.();
      return structuredClone(versions);
    },
    run: async (projectId, runId) => {
      duringRead?.();
      const run = runs.get(runId);
      return run?.projectId === projectId ? structuredClone(run) : undefined;
    },
    hash: sha256,
  };
  return {
    deps,
    record,
    revoke: (projectId: string) => void access.set(projectId, false),
    revokeDuringRead: (projectId: string) => void (duringRead = () => access.set(projectId, false)),
    rebuild: () => versions.reverse(),
    state: () => JSON.stringify([versions, [...runs]]),
  };
}
