import assert from "node:assert/strict";
import test from "node:test";
import { decodeStart } from "../src/adapters/contracts/start.ts";
import {
  readStart,
  startRun,
  type StartDeps,
  type WorkflowRevision,
} from "../src/application/start.ts";
import { runStore } from "./support/run-store.ts";

const D = "sha256:" + "d".repeat(64);
const ctx = { projectId: "P", actorId: "owner" };

function fixture() {
  const store = runStore();
  const revisions: WorkflowRevision[] = [
    { workflowId: "F", revision: 3, digest: D, definition: { steps: ["interview", "plan"] } },
  ];
  let head = "H0";
  let next = 0;
  const deps: StartDeps = {
    transact: store.transact,
    workflow: (_p, id, revision) =>
      revisions.find((r) => r.workflowId === id && r.revision === revision),
    head: () => head,
    verified: (_p, ref) => ref.id === "doc" && ref.digest === D,
    newRunId: () => "run-" + ++next,
  };
  const start = (input: unknown) => {
    const decoded = decodeStart(input);
    assert.ok(decoded);
    return startRun(deps, ctx, decoded.command, decoded.digest);
  };
  const setHead = (value: string) => void (head = value);
  return { store, revisions, deps, start, setHead };
}

function request(overrides: Record<string, unknown> = {}) {
  return {
    protocol: 1,
    type: "start",
    requestId: "K1",
    threadId: "T1",
    workflowId: "F",
    revision: 3,
    expectedHead: "H0",
    inputRefs: [{ id: "doc", digest: D }],
    ...overrides,
  };
}

test("US1 a lost reply and a retry produce one run pinned to revision 3 and H0", async () => {
  const f = fixture();
  const [first, second] = await Promise.all([f.start(request()), f.start(request())]);
  assert.ok(first.ok && second.ok);
  assert.equal(first.run.runId, second.run.runId);
  assert.deepEqual([first.replayed, second.replayed].sort(), [false, true]);
  assert.equal(first.run.revision, 3);
  assert.equal(first.run.head, "H0");
  const retry = await f.start(request());
  assert.ok(retry.ok && retry.replayed);
  const state = f.store.state();
  assert.equal(state.runs.length, 1);
  assert.deepEqual(state.intents, [{ runId: first.run.runId, kind: "interview" }]);
  assert.deepEqual(state.events, [{ runId: first.run.runId, sequence: 1, type: "started" }]);
});

test("key order does not change the request digest", () => {
  const a = decodeStart(request());
  const b = decodeStart(Object.fromEntries(Object.entries(request()).reverse()));
  assert.equal(a?.digest, b?.digest);
});

test("US2 reusing a key with different inputs is a conflict and the run is unchanged", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture();
    const first = await f.start(request());
    assert.ok(first.ok);
    f.revisions.push({ workflowId: "F", revision: 4, digest: D, definition: { steps: [] } });
    const before = structuredClone(f.store.state());
    const conflict = await f.start(request({ revision: 4 }));
    assert.equal(conflict.ok, false);
    assert.ok(!conflict.ok && conflict.reason === "key-conflict");
    assert.match(conflict.message, /new key/);
    assert.deepEqual(f.store.state(), before);
  }
});

test("US3 a new key starts a second run and the original retry keeps revision 3", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture();
    const first = await f.start(request());
    f.revisions.push({ workflowId: "F", revision: 4, digest: D, definition: { steps: [] } });
    const retry = await f.start(request());
    const second = await f.start(request({ requestId: "K2", revision: 4 }));
    assert.ok(first.ok && retry.ok && second.ok);
    assert.equal(retry.run.revision, 3);
    assert.equal(second.run.revision, 4);
    assert.notEqual(first.run.runId, second.run.runId);
    assert.equal(f.store.state().intents.length, 2);
  }
});

test("the frozen snapshot does not follow later template changes", async () => {
  const f = fixture();
  const started = await f.start(request());
  assert.ok(started.ok);
  (f.revisions[0].definition as { steps: string[] }).steps.push("changed");
  const again = await f.start(request());
  assert.ok(again.ok);
  assert.deepEqual(again.run.snapshot, { steps: ["interview", "plan"] });
  assert.throws(() => (started.run.snapshot as { steps: string[] }).steps.push("x"));
  assert.throws(() => (started.run.inputRefs as unknown as unknown[]).push({ id: "x" }));
  assert.ok(Object.isFrozen(started.run));
  await f.start(request({ requestId: "K2" }));
  const reread = await f.start(request());
  assert.ok(reread.ok && reread.replayed);
  assert.throws(() => (reread.run.snapshot as { steps: string[] }).steps.push("x"));
});

test("preflight refusals write nothing", async () => {
  const f = fixture();
  const refusals = [
    [request({ revision: 9 }), "unknown-revision"],
    [request({ expectedHead: "H9" }), "stale-head"],
    [request({ inputRefs: [{ id: "other", digest: D }] }), "unverified-input"],
  ] as const;
  for (const [input, reason] of refusals) {
    const result = await f.start(input);
    assert.ok(!result.ok && result.reason === reason);
  }
  assert.equal(f.store.state().version, 0);
});

test("a storage failure rolls back every record and a retry succeeds once", async () => {
  const f = fixture();
  f.store.failNextCommit(true);
  await assert.rejects(f.start(request()), /storage failure/);
  assert.deepEqual(f.store.state().runs, []);
  assert.deepEqual(f.store.state().receipts, []);
  f.store.failNextCommit(false);
  const retry = await f.start(request());
  assert.ok(retry.ok && !retry.replayed);
  assert.equal(f.store.state().runs.length, 1);
});

test("malformed commands are rejected at the adapter", () => {
  assert.equal(decodeStart(request({ extra: true })), undefined);
  assert.equal(decodeStart(request({ revision: Infinity })), undefined);
  assert.equal(decodeStart(request({ revision: 0 })), undefined);
  assert.equal(decodeStart(request({ inputRefs: [{ id: "doc", digest: "bad" }] })), undefined);
  assert.equal(decodeStart(request({ protocol: 2 })), undefined);
});

test("reopened start records show subject only and stay scoped to the actor", async () => {
  const f = fixture();
  const started = await f.start(request());
  assert.ok(started.ok);
  assert.deepEqual(await readStart(f.deps, ctx, "K1"), {
    status: "found",
    requestId: "K1",
    runId: started.run.runId,
    workflowId: "F",
    revision: 3,
    head: "H0",
    snapshotDigest: D,
    digest: f.store.state().receipts[0].digest,
  });
  const version = f.store.state().version;
  assert.deepEqual(await readStart(f.deps, { ...ctx, actorId: "other" }, "K1"), {
    status: "not-found",
  });
  assert.deepEqual(await readStart(f.deps, { ...ctx, projectId: "Q" }, "K1"), {
    status: "not-found",
  });
  assert.equal(f.store.state().version, version, "reads do not write");
});

test("a receipt without its run is reported as missing-run, not as a key conflict", async () => {
  const f = fixture();
  await f.start(request());
  f.store.state().runs.length = 0;
  const result = await f.start(request());
  assert.ok(!result.ok && result.reason === "missing-run");
  assert.deepEqual(await readStart(f.deps, ctx, "K1"), { status: "missing-run", runId: "run-1" });
});

test("sustained contention stops after a bounded number of attempts", async () => {
  const f = fixture();
  let calls = 0;
  await assert.rejects(
    f.store.transact(async (tx) => {
      calls++;
      await f.start(request({ requestId: "K" + calls }));
      const run = f.store.state().runs[0];
      tx.commit(
        { projectId: "P", actorId: "owner", requestId: "outer", digest: "d", runId: run.runId },
        run,
        { runId: run.runId, sequence: 1, type: "started" },
        { runId: run.runId, kind: "interview" },
      );
    }),
    /transaction contention/,
  );
  assert.equal(calls, 5);
});
