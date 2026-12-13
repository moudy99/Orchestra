import assert from "node:assert/strict";
import test from "node:test";
import { controlRun, type ControlDeps, type Revalidation } from "../src/application/control.ts";
import { claim } from "../src/application/dispatch.ts";
import type { Operation, OperationStore } from "../src/application/ports/dispatch.ts";
import { reconcileBarrier } from "../src/application/recover.ts";
import { isOpen, type Action, type Barrier } from "../src/domain/control.ts";
import { evaluateSettlement } from "../src/domain/settlement.ts";

function operation(key: string, status: Operation["status"]): Operation {
  return {
    projectId: "P1",
    runId: "run",
    operationKey: key,
    visitId: "V-" + key,
    assignmentId: "tester",
    status,
    ...(status === "pending" ? {} : { attemptId: "A-" + key }),
  };
}

function fixture(operations: Operation[], revalidation?: Revalidation) {
  let barrier: Barrier = {
    runId: "run",
    version: 0,
    actorId: "owner",
    requestId: "start",
    mode: "running",
    unsettledKeys: [],
    resumed: [],
  };
  const rows = new Map(operations.map((o) => [o.operationKey, o]));
  const stops: string[] = [];
  const failing = new Set<string>();
  let afterSnapshot: (() => void) | undefined;
  const deps: ControlDeps = {
    barriers: {
      get: async (p, r) => {
        await Promise.resolve();
        return p === "P1" && r === "run" ? barrier : undefined;
      },
      compareAndSet: async (p, expected, next) => {
        await Promise.resolve();
        if (p !== "P1" || barrier.version !== expected) return false;
        barrier = next;
        return true;
      },
    },
    owner: (p, r) => (p === "P1" && r === "run" ? "owner" : undefined),
    operations: async (p, r) => {
      const found = [...rows.values()].filter((o) => o.projectId === p && o.runId === r);
      afterSnapshot?.();
      afterSnapshot = undefined;
      return found;
    },
    stop: async (key) => {
      stops.push(key);
      if (failing.delete(key)) throw new Error("stop unavailable");
    },
    revalidate: async () => revalidation ?? { ok: true, intents: [{ id: "T3", kind: "dispatch" }] },
  };
  const store: OperationStore = {
    get: async (p, key) => (rows.get(key)?.projectId === p ? rows.get(key) : undefined),
    compareAndSet: async (expected, next) => {
      const row = rows.get(expected.operationKey);
      if (!row || row.status !== expected.status || row.claimToken !== expected.claimToken)
        return false;
      rows.set(next.operationKey, next);
      return true;
    },
  };
  const guards = { open: () => isOpen(barrier), granted: () => true };
  const control = (action: Action, requestId: string, expectedVersion = barrier.version) =>
    controlRun(deps, "P1", "run", { actorId: "owner", requestId, expectedVersion, action });
  const set = (key: string, status: Operation["status"]) => {
    const row = rows.get(key);
    assert.ok(row);
    rows.set(key, { ...row, status });
  };
  const tryClaim = (key: string) =>
    claim(store, guards, "P1", key, {
      token: "t-" + key,
      attemptId: "A-" + key,
      now: 0,
      durationMs: 1000,
    });
  const onSnapshot = (run: () => void) => void (afterSnapshot = run);
  return { deps, control, set, stops, failing, onSnapshot, tryClaim, barrier: () => barrier, rows };
}

test("US1 pause and resume after testers settle keeps evidence and resumes only missing work", async () => {
  const f = fixture([
    operation("T1", "acknowledged"),
    operation("T2", "acknowledged"),
    operation("T3", "pending"),
  ]);
  const paused = await f.control("pause", "r1");
  assert.ok(paused.ok && !paused.replayed);
  assert.equal(paused.barrier.mode, "pausing");
  assert.deepEqual(paused.barrier.unsettledKeys, ["T1", "T2"]);
  assert.deepEqual(f.stops, ["T1", "T2"]);
  assert.deepEqual(await f.tryClaim("T3"), { ok: false, reason: "paused" });
  assert.deepEqual(await f.control("resume", "r2"), { ok: false, reason: "unsettled" });

  f.set("T1", "settled");
  assert.equal((await reconcileBarrier(f.deps, "P1", "run")).ok && f.barrier().mode, "pausing");
  f.set("T2", "settled");
  const reconciled = await reconcileBarrier(f.deps, "P1", "run");
  assert.ok(reconciled.ok);
  assert.equal(reconciled.barrier.mode, "paused");
  assert.deepEqual(reconciled.barrier.unsettledKeys, []);

  const resumed = await f.control("resume", "r3");
  assert.ok(resumed.ok);
  assert.equal(resumed.barrier.mode, "running");
  assert.deepEqual(resumed.resumed, [{ id: "T3", kind: "dispatch" }]);
  assert.equal(f.rows.get("T1")?.status, "settled");
  assert.ok((await f.tryClaim("T3")).ok);
});

test("resume is refused when revalidation fails and the barrier stays paused", async () => {
  const f = fixture([], { ok: false, reason: "head moved" });
  assert.ok((await f.control("pause", "r1")).ok);
  assert.equal(f.barrier().mode, "paused");
  assert.deepEqual(await f.control("resume", "r2"), {
    ok: false,
    reason: "ineligible",
    detail: "head moved",
  });
  assert.equal(f.barrier().mode, "paused");
});

test("US2 cancellation racing a late success and a resume schedules nothing and completes after reconciliation", async () => {
  for (const round of [1, 2]) {
    const f = fixture([operation("W", "sending"), operation("N", "pending")]);
    const version = f.barrier().version;
    const [cancel, resume] = await Promise.all([
      f.control("cancel", "c" + round, version),
      f.control("resume", "u" + round, version),
    ]);
    assert.ok(cancel.ok);
    assert.equal(cancel.barrier.mode, "cancelling");
    assert.ok(resume.ok && resume.replayed, "resume while running changes nothing");

    f.set("W", "acknowledged");
    const late = evaluateSettlement({
      barrierOpen: isOpen(f.barrier()),
      state: { cursor: "test", version: 1 },
      operation: { operationKey: "W", attemptId: "A-W", status: "acknowledged" },
      head: "H",
      subject: { attemptId: "A-W", head: "H" },
      staged: { ok: true, artifactId: "art", digest: "d", reportDigest: "r" },
      deliveryDigest: "r",
      route: { to: "next", intents: [{ id: "i", kind: "dispatch" }] },
    });
    assert.deepEqual(late, { ok: false, reason: "cancelled" });
    assert.deepEqual(await f.control("resume", "u2-" + round), { ok: false, reason: "cancelled" });
    assert.deepEqual(await f.tryClaim("N"), { ok: false, reason: "paused" });
    assert.equal(f.barrier().mode, "cancelling");

    f.set("W", "settled");
    const done = await reconcileBarrier(f.deps, "P1", "run");
    assert.ok(done.ok);
    assert.equal(done.barrier.mode, "cancelled");
    assert.equal(f.rows.get("N")?.status, "pending");
  }
});

test("US3 cancel takes precedence over a resume racing at the same version", async () => {
  for (const order of [0, 1]) {
    const f = fixture([operation("W", "uncertain")]);
    assert.ok((await f.control("pause", "p")).ok);
    const version = f.barrier().version;
    const requests = [
      () => f.control("resume", "u", version),
      () => f.control("cancel", "c", version),
    ];
    if (order) requests.reverse();
    await Promise.all(requests.map((run) => run()));
    const retry = await f.control("cancel", "c2");
    assert.ok(retry.ok);
    assert.equal(f.barrier().mode, "cancelling");
    assert.deepEqual(f.barrier().unsettledKeys, ["W"]);
    assert.deepEqual(await f.control("resume", "u2"), { ok: false, reason: "cancelled" });
    const reopened = await reconcileBarrier(f.deps, "P1", "run");
    assert.ok(reopened.ok);
    assert.deepEqual(reopened.barrier.unsettledKeys, ["W"], "an uncertain writer stays visible");
    assert.equal(f.rows.get("W")?.status, "uncertain");
  }
});

test("repeated controls replay, and a reused request id for another action conflicts", async () => {
  const f = fixture([operation("W", "sending")]);
  const first = await f.control("pause", "r1");
  assert.ok(first.ok);
  const again = await f.control("pause", "r1", 0);
  assert.ok(again.ok && again.replayed);
  assert.equal(f.barrier().version, 1);
  assert.deepEqual(await f.control("cancel", "r1"), { ok: false, reason: "key-conflict" });
  assert.deepEqual(await f.control("cancel", "r9", 0), { ok: false, reason: "version-conflict" });
  assert.deepEqual(f.stops, ["W", "W"], "a replay requests the unsettled stops again");
});

test("only the owner controls a run and the reopened barrier holds identifiers only", async () => {
  const f = fixture([operation("W", "sending")]);
  const stranger = await controlRun(f.deps, "P1", "run", {
    actorId: "someone",
    requestId: "x",
    expectedVersion: 0,
    action: "cancel",
  });
  assert.deepEqual(stranger, { ok: false, reason: "not-owner" });
  assert.deepEqual(
    await controlRun(f.deps, "P2", "run", {
      actorId: "owner",
      requestId: "x",
      expectedVersion: 0,
      action: "cancel",
    }),
    { ok: false, reason: "not-found" },
  );
  assert.ok((await f.control("cancel", "c1")).ok);
  assert.deepEqual(Object.keys(f.barrier()).sort(), [
    "actorId",
    "mode",
    "requestId",
    "resumed",
    "runId",
    "unsettledKeys",
    "version",
  ]);
});

test("REV-001 a writer that starts sending after the snapshot is added before stops are requested", async () => {
  const f = fixture([operation("W", "pending")]);
  f.onSnapshot(() => f.set("W", "sending"));
  const paused = await f.control("pause", "p1");
  assert.ok(paused.ok);
  assert.equal(paused.barrier.mode, "pausing");
  assert.deepEqual(paused.barrier.unsettledKeys, ["W"]);
  assert.deepEqual(f.barrier(), paused.barrier);
  assert.deepEqual(f.stops, ["W"]);
});

test("REV-002 a failed stop is reported and recovery requests it again", async () => {
  const f = fixture([operation("W", "sending")]);
  f.failing.add("W");
  const cancelled = await f.control("cancel", "c1");
  assert.ok(cancelled.ok);
  assert.deepEqual(cancelled.stopFailed, ["W"]);
  const recovered = await reconcileBarrier(f.deps, "P1", "run");
  assert.ok(recovered.ok);
  assert.deepEqual(recovered.stopFailed, []);
  assert.deepEqual(f.stops, ["W", "W"]);
});

test("REV-003 a replayed resume returns the intents recorded when it committed", async () => {
  const f = fixture([]);
  assert.ok((await f.control("pause", "p1")).ok);
  const first = await f.control("resume", "r1");
  assert.ok(first.ok);
  const replay = await f.control("resume", "r1", 0);
  assert.ok(replay.ok && replay.replayed);
  assert.deepEqual(replay.resumed, [{ id: "T3", kind: "dispatch" }]);
  const other = await f.control("resume", "r2");
  assert.ok(other.ok && other.replayed);
  assert.deepEqual(other.resumed, []);
});

test("REV-004 two different stops at one version commit exactly one barrier", async () => {
  const f = fixture([operation("W", "sending")]);
  const results = await Promise.all([f.control("pause", "p1", 0), f.control("cancel", "c1", 0)]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.deepEqual(
    results.filter((r) => !r.ok),
    [{ ok: false, reason: "version-conflict" }],
  );
  assert.equal(f.barrier().version, 1);
});

test("REV-001 a barrier changed by recovery during settling is returned as stored", async () => {
  const f = fixture([operation("W", "sending"), operation("N", "pending")]);
  f.onSnapshot(() => f.set("N", "sending"));
  let calls = 0;
  const deps: ControlDeps = {
    ...f.deps,
    barriers: {
      get: f.deps.barriers.get,
      compareAndSet: async (p, expected, next) => {
        calls += 1;
        if (calls === 2) {
          f.set("W", "settled");
          f.set("N", "settled");
          assert.ok((await reconcileBarrier(f.deps, "P1", "run")).ok);
        }
        return f.deps.barriers.compareAndSet(p, expected, next);
      },
    },
  };
  const paused = await controlRun(deps, "P1", "run", {
    actorId: "owner",
    requestId: "p1",
    expectedVersion: 0,
    action: "pause",
  });
  assert.ok(paused.ok);
  assert.deepEqual(paused.barrier, f.barrier());
  assert.equal(paused.barrier.mode, "paused");
  assert.deepEqual(paused.stopFailed, []);
});

test("REV-002 a replayed cancel reports stops that fail again", async () => {
  const f = fixture([operation("W", "sending")]);
  assert.ok((await f.control("cancel", "c1")).ok);
  f.failing.add("W");
  const replay = await f.control("cancel", "c1", 0);
  assert.ok(replay.ok && replay.replayed);
  assert.deepEqual(replay.stopFailed, ["W"]);
});

test("REV-001 the owner resumes a pausing run once its writers settle without a separate recovery", async () => {
  const f = fixture([operation("W", "sending")]);
  assert.ok((await f.control("pause", "p1")).ok);
  assert.equal(f.barrier().mode, "pausing");
  assert.deepEqual(await f.control("resume", "r1"), { ok: false, reason: "unsettled" });
  f.set("W", "settled");
  const resumed = await f.control("resume", "r2");
  assert.ok(resumed.ok && !resumed.replayed);
  assert.equal(f.barrier().mode, "running");
  assert.deepEqual(f.barrier().unsettledKeys, []);
});
