import assert from "node:assert/strict";
import test from "node:test";
import { canonical } from "../src/adapters/contracts/canonical.ts";
import { decodeDelivery } from "../src/adapters/contracts/delivery.ts";
import type { Operation } from "../src/application/ports/dispatch.ts";
import type { JournalEvent, RunState } from "../src/application/ports/journal.ts";
import { receiveResult, type ReceiveDeps } from "../src/application/receive.ts";
import type { Settlement, SettleTransaction } from "../src/application/run.ts";
import { sha256 } from "../src/classify.ts";
import type { Delivery, Dispatch, Prior } from "../src/domain/correlation.ts";
import type { Staged } from "../src/domain/settlement.ts";

const D = "sha256:" + "d".repeat(64);
const model = { instanceId: "provider", model: "test" };

function delivery(overrides: Record<string, unknown> = {}, eventId = "E7"): Delivery {
  const payload = {
    schemaVersion: 1,
    runId: "run",
    visitId: "visit",
    assignmentId: "staff",
    attemptId: "A2",
    eventId,
    snapshotDigest: D,
    head: "H2",
    parentDigests: [{ id: "requirements", digest: D }],
    requestedModel: model,
    actualModel: model,
    startedAt: "2026-01-01T00:00:00Z",
    finishedAt: "2026-01-01T00:01:00Z",
    status: "completed",
    kind: "requirements",
    payload: {
      revision: 1,
      goal: "goal",
      criteria: [{ id: "c1", expected: "works" }],
      assumptions: [],
      exclusions: [],
      unresolved: [],
    },
    ...overrides,
  };
  const decoded = decodeDelivery(
    { protocol: 1, type: "result", sourceId: "S1", eventId, externalRef: "T2", payload },
    sha256,
  );
  assert.ok(decoded);
  return decoded;
}

const dispatch: Dispatch = {
  projectId: "P1",
  sourceId: "S1",
  externalRef: "T2",
  runId: "run",
  visitId: "visit",
  assignmentId: "staff",
  attemptId: "A2",
  head: "H2",
  parentDigests: [{ id: "requirements", digest: D }],
  active: true,
};

type World = {
  dispositions: Map<string, Prior>;
  settlements: Map<string, Settlement>;
  state: RunState;
  operation: Operation;
  events: JournalEvent[];
  links: string[];
  staged: string[];
  barrierOpen: boolean;
  head: string;
};

function fixture(options: { stage?: Staged | Error; interruptAfterCommit?: boolean } = {}) {
  let world: World = {
    dispositions: new Map(),
    settlements: new Map(),
    state: {
      runId: "run",
      projectId: "P1",
      version: 3,
      sequence: 5,
      cursor: "requirements",
      counters: {},
      question: null,
      pending: [{ id: "op-staff", kind: "dispatch" }],
    },
    operation: {
      projectId: "P1",
      runId: "run",
      operationKey: "op-staff",
      visitId: "visit",
      assignmentId: "staff",
      status: "acknowledged",
      attemptId: "A2",
    },
    events: [],
    links: [],
    staged: [],
    barrierOpen: true,
    head: "H2",
  };
  let interrupt = options.interruptAfterCommit ?? false;
  const stagedKeys = new Set<string>();
  let lock = Promise.resolve();
  const key = (...parts: string[]) => parts.join("/");
  const deps: ReceiveDeps = {
    route: (cursor, kind) =>
      cursor === "requirements" && kind === "requirements"
        ? { to: "design", intents: [{ id: "i-design", kind: "dispatch" }] }
        : undefined,
    stage: async (_p, stageKey, report) => {
      const result = options.stage ?? {
        ok: true,
        artifactId: "art-1",
        digest: D,
        reportDigest: sha256(canonical(report)),
      };
      if (result instanceof Error) throw result;
      if (result.ok && !stagedKeys.has(stageKey)) {
        stagedKeys.add(stageKey);
        world.staged.push(result.artifactId);
      }
      return result;
    },
    transact: async (work) => {
      const run = lock.then(async () => {
        const draft: World = {
          ...world,
          dispositions: new Map(world.dispositions),
          settlements: new Map(world.settlements),
          events: [...world.events],
          links: [...world.links],
        };
        const tx: SettleTransaction = {
          disposition: (p, s, e) => draft.dispositions.get(key(p, s, e)),
          dispatch: (p, s, ref) =>
            p === dispatch.projectId && s === dispatch.sourceId && ref === dispatch.externalRef
              ? dispatch
              : undefined,
          record: (p, s, e, prior) => {
            assert.ok(!draft.dispositions.has(key(p, s, e)), "a disposition is recorded once");
            draft.dispositions.set(key(p, s, e), prior);
          },
          settlement: (p, s, e) => draft.settlements.get(key(p, s, e)),
          state: (p, r) => (p === "P1" && r === draft.state.runId ? draft.state : undefined),
          operation: (p, r, a) =>
            p === "P1" && r === draft.operation.runId && a === draft.operation.attemptId
              ? draft.operation
              : undefined,
          barrierOpen: () => draft.barrierOpen,
          head: () => draft.head,
          commit: (change) => {
            const s = change.settlement;
            draft.settlements.set(key(s.projectId, s.sourceId, s.sourceEventId), s);
            draft.state = change.state;
            draft.events.push(...change.events);
            draft.operation = change.operation;
            draft.links.push(change.artifactId);
          },
        };
        const result = await work(tx);
        world = draft;
        if (interrupt && draft.links.length > 0) {
          interrupt = false;
          throw new Error("interrupted after commit");
        }
        return result;
      });
      lock = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
  };
  return {
    deps,
    world: () => world,
    set: (patch: Partial<World>) => (world = { ...world, ...patch }),
  };
}

test("A05 a verified result delivered twice settles once with one legal next intent", async () => {
  const { deps, world } = fixture();
  const first = await receiveResult(deps, "P1", delivery());
  const second = await receiveResult(deps, "P1", delivery());
  assert.deepEqual(world().staged, ["art-1"], "a replay stages nothing");
  assert.ok(first.kind === "settled" && !first.replayed);
  assert.ok(second.kind === "settled" && second.replayed);
  const w = world();
  assert.equal(w.settlements.size, 1);
  assert.deepEqual(w.links, ["art-1"]);
  assert.deepEqual(
    w.events.map((e) => [e.sequence, e.change.type]),
    [
      [6, "settled"],
      [7, "advanced"],
    ],
  );
  assert.equal(w.state.cursor, "design");
  assert.equal(w.state.version, 4);
  assert.equal(w.operation.status, "settled");
  assert.equal(second.settlement.expectedVersion, 3);
  assert.deepEqual(second.settlement.artifactIds, ["art-1"]);
});

test("concurrent duplicates still settle once", async () => {
  const { deps, world } = fixture();
  const results = await Promise.all([
    receiveResult(deps, "P1", delivery()),
    receiveResult(deps, "P1", delivery()),
  ]);
  assert.deepEqual(
    results.map((r) => r.kind),
    ["settled", "settled"],
  );
  assert.deepEqual(world().links, ["art-1"]);
  assert.deepEqual(world().staged, ["art-1"], "staging is idempotent by source and event");
  assert.equal(world().events.length, 2);
});

test("the same event id with a different body is a conflict", async () => {
  const { deps, world } = fixture();
  await receiveResult(deps, "P1", delivery());
  const changed = await receiveResult(deps, "P1", delivery({ finishedAt: "2026-01-01T00:02:00Z" }));
  assert.equal(changed.kind, "conflict");
  assert.equal(world().events.length, 2);
});

test("A08 a missing evidence file opens no next work", async () => {
  const { deps, world } = fixture({ stage: { ok: false, reason: "missing" } });
  const result = await receiveResult(deps, "P1", delivery());
  assert.equal(result.kind, "quarantined");
  assert.ok(result.kind === "quarantined");
  assert.equal(result.reason, "missing-evidence");
  assert.equal(world().settlements.size, 0);
  assert.equal(world().events.length, 0);
  assert.equal(world().operation.status, "acknowledged");
  assert.deepEqual(world().links, []);
});

test("REV-001 a transient staging failure is reported as such and a redelivery settles", async () => {
  const options: { stage?: Staged | Error } = { stage: new Error("disk") };
  const { deps, world } = fixture(options);
  const result = await receiveResult(deps, "P1", delivery());
  assert.deepEqual(result, { kind: "quarantined", reason: "stage-failed" });
  assert.equal(world().settlements.size, 0);
  assert.equal(world().events.length, 0);
  delete options.stage;
  const retried = await receiveResult(deps, "P1", delivery());
  assert.ok(retried.kind === "settled" && !retried.replayed);
  assert.deepEqual(world().links, ["art-1"]);
  assert.equal(world().events.length, 2);
});

test("cancellation winning while evidence is staged leaves the staged evidence recoverable", async () => {
  const { deps, world, set } = fixture();
  const stage = deps.stage;
  const raced: ReceiveDeps = {
    ...deps,
    stage: async (p, k, r) => {
      const staged = await stage(p, k, r);
      set({ barrierOpen: false });
      return staged;
    },
  };
  const result = await receiveResult(raced, "P1", delivery());
  assert.deepEqual(result, { kind: "quarantined", reason: "cancelled" });
  assert.deepEqual(world().staged, ["art-1"]);
  assert.deepEqual(world().links, []);
  assert.equal(world().events.length, 0);
  assert.equal(world().settlements.size, 0);
  assert.deepEqual(await receiveResult(deps, "P1", delivery()), {
    kind: "quarantined",
    reason: "cancelled",
  });
  set({ barrierOpen: true });
  const resumed = await receiveResult(deps, "P1", delivery());
  assert.ok(resumed.kind === "settled", "staged evidence is recoverable after the barrier reopens");
  assert.deepEqual(world().links, ["art-1"]);
});

test("eligibility is re-evaluated from trusted state, never the report", async () => {
  const stale = fixture();
  stale.set({ head: "H3" });
  const moved = await receiveResult(stale.deps, "P1", delivery());
  assert.ok(moved.kind === "quarantined");
  assert.equal(moved.reason, "stale-head");

  const pending = fixture();
  pending.set({ operation: { ...pending.world().operation, status: "sending" } });
  const early = await receiveResult(pending.deps, "P1", delivery());
  assert.ok(early.kind === "quarantined");
  assert.equal(early.reason, "attempt-mismatch");

  const elsewhere = fixture();
  elsewhere.set({ state: { ...elsewhere.world().state, cursor: "review" } });
  const unrouted = await receiveResult(elsewhere.deps, "P1", delivery());
  assert.ok(unrouted.kind === "quarantined");
  assert.equal(unrouted.reason, "no-route");
  assert.equal(elsewhere.world().events.length, 0);
});

test("REV-002 staged evidence that differs from the verified delivery is quarantined", async () => {
  const { deps, world } = fixture({
    stage: { ok: true, artifactId: "art-x", digest: D, reportDigest: "sha256:" + "e".repeat(64) },
  });
  assert.deepEqual(await receiveResult(deps, "P1", delivery()), {
    kind: "quarantined",
    reason: "evidence-mismatch",
  });
  assert.deepEqual(world().links, []);
  assert.equal(world().settlements.size, 0);
});

test("REV-004 a changed body before any settlement is a conflict with no settlement", async () => {
  const { deps, world, set } = fixture();
  set({ barrierOpen: false });
  assert.equal((await receiveResult(deps, "P1", delivery())).kind, "quarantined");
  set({ barrierOpen: true });
  const changed = await receiveResult(deps, "P1", delivery({ finishedAt: "2026-01-01T00:05:00Z" }));
  assert.equal(changed.kind, "refused");
  assert.ok(changed.kind === "refused" && changed.status === "conflict");
  assert.equal(world().settlements.size, 0);
  assert.equal(world().events.length, 0);
});

test("an unattributed delivery is refused without a settlement", async () => {
  const { deps, world } = fixture();
  const result = await receiveResult(deps, "P1", delivery({ attemptId: "A9" }));
  assert.equal(result.kind, "refused");
  assert.equal(world().settlements.size, 0);
  assert.deepEqual(world().staged, [], "unverified deliveries are never staged");
});

test("SC-003 a reopened settlement matches the original subject and outcome without report content", async () => {
  const { deps, world } = fixture();
  const original = await receiveResult(deps, "P1", delivery());
  const reopened = await receiveResult(deps, "P1", delivery());
  assert.ok(original.kind === "settled" && reopened.kind === "settled");
  const subject = (s: Settlement) => [s.runId, s.attemptId, s.sourceEventId, s.outcome];
  assert.deepEqual(subject(reopened.settlement), subject(original.settlement));
  assert.deepEqual(subject(original.settlement), ["run", "A2", "E7", "settled"]);
  const stored = JSON.stringify([...world().settlements.values()]);
  assert.ok(!stored.includes("goal") && !stored.includes("works"), "no report content is stored");
  assert.equal(world().settlements.size, 1);
});

test("A10 a replay after an interruption right after commit yields one receipt, link and intent", async () => {
  const { deps, world } = fixture({ interruptAfterCommit: true });
  await assert.rejects(receiveResult(deps, "P1", delivery()), /interrupted/);
  const replay = await receiveResult(deps, "P1", delivery());
  assert.ok(replay.kind === "settled" && replay.replayed);
  assert.equal(world().settlements.size, 1);
  assert.deepEqual(world().links, ["art-1"]);
  assert.equal(world().events.filter((e) => e.change.type === "advanced").length, 1);
});
