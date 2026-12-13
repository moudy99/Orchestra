import assert from "node:assert/strict";
import test from "node:test";
import type { Change, JournalEvent, RunState } from "../src/application/ports/journal.ts";
import { applyTransition, fold, genesis, type Transition } from "../src/application/run.ts";
import { journalStore, type FailurePoint } from "./support/run-store.ts";

const ctx = { projectId: "P", actorId: "owner" };
const D = "sha256:" + "d".repeat(64);

function history(): JournalEvent[] {
  const changes: Change[] = [
    { type: "started", cursor: "interview" },
    { type: "asked", question: "Q1" },
    { type: "answered" },
    { type: "counted", counter: "interviews" },
    { type: "asked", question: "Q2" },
    { type: "answered" },
    { type: "counted", counter: "interviews" },
    { type: "advanced", to: "confirm", intents: [] },
    { type: "asked", question: "Approve scope?" },
  ];
  let cursor = "";
  return changes.map((change, index) => {
    const event = { runId: "R", sequence: index + 1, from: cursor, change };
    cursor = fold({ ...genesis("P", "R"), cursor }, [event]).cursor;
    return event;
  });
}

function fixture() {
  const store = journalStore();
  const events = history();
  const run: RunState = { ...fold(genesis("P", "R"), events), version: 4 };
  store.seed(run, events);
  return { store, run };
}

const decision: Transition = {
  runId: "R",
  expectedVersion: 4,
  requestKey: "approve-1",
  digest: D,
  changes: [
    { type: "answered" },
    { type: "advanced", to: "plan", intents: [{ id: "dispatch-plan-1", kind: "dispatch" }] },
  ],
};

async function replayMatches(store: ReturnType<typeof journalStore>) {
  const stored = await store.journal.read("P", "R");
  const events = await store.journal.events("P", "R");
  assert.ok(stored);
  assert.deepEqual(
    events.map((e) => e.sequence),
    events.map((_, i) => i + 1),
  );
  const { version, ...replayed } = fold(genesis("P", "R"), events);
  const { version: _v, ...current } = stored;
  assert.deepEqual(replayed, current);
}

test("US1 one decision commits version 5 ending at event 11 with one receipt and action", async () => {
  const f = fixture();
  assert.equal(f.run.sequence, 9);
  const result = await applyTransition(f.store.journal, ctx, decision);
  assert.deepEqual(result, { ok: true, version: 5, sequence: 11, replayed: false });
  const state = await f.store.journal.read("P", "R");
  assert.equal(state?.cursor, "plan");
  assert.equal(state?.question, null);
  assert.deepEqual(state?.pending, [{ id: "dispatch-plan-1", kind: "dispatch" }]);
  const snapshot = f.store.snapshot();
  assert.equal(snapshot.receipts.length, 1);
  const events = await f.store.journal.events("P", "R");
  assert.deepEqual(
    events.slice(-2).map((e) => [e.sequence, e.from]),
    [
      [10, "confirm"],
      [11, "confirm"],
    ],
  );
  await replayMatches(f.store);
});

test("a repeated request returns the committed result and a changed one conflicts", async () => {
  const f = fixture();
  await applyTransition(f.store.journal, ctx, decision);
  assert.deepEqual(await applyTransition(f.store.journal, ctx, decision), {
    ok: true,
    version: 5,
    sequence: 11,
    replayed: true,
  });
  assert.deepEqual(
    await applyTransition(f.store.journal, ctx, {
      ...decision,
      digest: "sha256:" + "e".repeat(64),
    }),
    { ok: false, reason: "key-conflict" },
  );
  assert.equal((await f.store.journal.events("P", "R")).length, 11);
});

test("US2 two workers on version 4 commit once and the loser leaves nothing", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture();
    const other: Transition = {
      ...decision,
      requestKey: "worker-2",
      changes: [{ type: "counted", counter: "reviews" }],
    };
    const results = await Promise.all([
      applyTransition(f.store.journal, ctx, decision),
      applyTransition(f.store.journal, ctx, other),
    ]);
    assert.deepEqual(
      results.map((r) => r.ok),
      [true, false],
    );
    assert.deepEqual(results[1], { ok: false, reason: "version-conflict" });
    const snapshot = f.store.snapshot();
    assert.equal(snapshot.events.length, 11);
    assert.equal(snapshot.receipts.length, 1);
    assert.equal(snapshot.runs[0].counters.reviews, undefined);
    await replayMatches(f.store);
  }
});

test("REV-001 a concurrent retry of the same request replays the committed outcome", async () => {
  const f = fixture();
  const results = await Promise.all([
    applyTransition(f.store.journal, ctx, decision),
    applyTransition(f.store.journal, ctx, decision),
  ]);
  assert.deepEqual(results, [
    { ok: true, version: 5, sequence: 11, replayed: false },
    { ok: true, version: 5, sequence: 11, replayed: true },
  ]);
  assert.equal(f.store.snapshot().receipts.length, 1);
});

test("REV-002 events are scoped to the project that owns the run", async () => {
  const f = fixture();
  const events = history();
  f.store.seed({ ...fold(genesis("Q", "R"), events), version: 4 }, events);
  assert.equal((await f.store.journal.events("P", "R")).length, 9);
  assert.ok((await applyTransition(f.store.journal, ctx, decision)).ok);
  assert.equal((await f.store.journal.events("P", "R")).length, 11);
  assert.equal((await f.store.journal.events("Q", "R")).length, 9);
  assert.deepEqual(await f.store.journal.events("Z", "R"), []);
});

test("REV-002 unsupported or malformed changes are refused before any write", async () => {
  const f = fixture();
  const bad = [
    [{ type: "renamed", to: "x" }],
    [{ type: "advanced", to: "", intents: [] }],
    [{ type: "advanced", to: "plan", intents: [{ id: "" }] }],
    [{ type: "counted" }],
    [null],
  ] as unknown as Change[][];
  for (const changes of bad)
    assert.deepEqual(await applyTransition(f.store.journal, ctx, { ...decision, changes }), {
      ok: false,
      reason: "invalid",
    });
  assert.deepEqual(await applyTransition(f.store.journal, ctx, { ...decision, requestKey: "" }), {
    ok: false,
    reason: "invalid",
  });
  assert.equal(f.store.snapshot().events.length, 9);
});

test("REV-001 the journal refuses events for another run", async () => {
  const f = fixture();
  const run = await f.store.journal.read("P", "R");
  assert.ok(run);
  const stray = {
    runId: "OTHER",
    sequence: 10,
    from: run.cursor,
    change: { type: "answered" },
  } as const;
  const receipt = { ...ctx, requestKey: "k", digest: D, runId: "R", version: 5, sequence: 10 };
  await assert.rejects(f.store.journal.commit(4, { ...run, version: 5 }, [stray], receipt));
  assert.equal(f.store.snapshot().events.length, 9);
});

test("US2 a failure before any write leaves no partial cursor, event, counter or receipt", async () => {
  for (const point of ["state", "events", "receipt"] as FailurePoint[]) {
    for (let run = 0; run < 2; run++) {
      const f = fixture();
      const before = f.store.snapshot();
      f.store.failAt(point);
      await assert.rejects(applyTransition(f.store.journal, ctx, decision), /write failed/);
      assert.deepEqual(f.store.snapshot(), before, point);
      const retry = await applyTransition(f.store.journal, ctx, decision);
      assert.deepEqual(retry, { ok: true, version: 5, sequence: 11, replayed: false });
      await replayMatches(f.store);
    }
  }
});

test("US3 readers see sequence 9 or 11 and never 10", async () => {
  for (const fails of [true, false]) {
    for (let run = 0; run < 2; run++) {
      const f = fixture();
      const release = f.store.hold();
      if (fails) f.store.failAt("receipt");
      const pending = applyTransition(f.store.journal, ctx, decision);
      await new Promise((resolve) => setImmediate(resolve));
      const during = await f.store.journal.read("P", "R");
      assert.equal(during?.sequence, 9);
      assert.equal((await f.store.journal.events("P", "R")).length, 9);
      release();
      if (fails) {
        await assert.rejects(pending);
        assert.equal((await f.store.journal.read("P", "R"))?.sequence, 9);
        await applyTransition(f.store.journal, ctx, decision);
      } else await pending;
      const after = await f.store.journal.events("P", "R");
      assert.deepEqual(
        after.map((e) => e.sequence),
        Array.from({ length: 11 }, (_, i) => i + 1),
      );
    }
  }
});

test("stale versions, empty transitions and other projects are refused", async () => {
  const f = fixture();
  assert.deepEqual(
    await applyTransition(f.store.journal, ctx, { ...decision, expectedVersion: 3 }),
    {
      ok: false,
      reason: "version-conflict",
    },
  );
  assert.deepEqual(await applyTransition(f.store.journal, ctx, { ...decision, changes: [] }), {
    ok: false,
    reason: "invalid",
  });
  assert.deepEqual(
    await applyTransition(f.store.journal, ctx, { ...decision, expectedVersion: -1 }),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(await applyTransition(f.store.journal, { ...ctx, projectId: "Q" }, decision), {
    ok: false,
    reason: "not-found",
  });
  assert.equal(f.store.snapshot().receipts.length, 0);
});

test("reopened receipts carry the subject without event content and are actor scoped", async () => {
  const f = fixture();
  await applyTransition(f.store.journal, ctx, decision);
  const receipt = await f.store.journal.receipt("P", "owner", "approve-1");
  assert.deepEqual(receipt, {
    projectId: "P",
    actorId: "owner",
    requestKey: "approve-1",
    digest: D,
    runId: "R",
    version: 5,
    sequence: 11,
  });
  assert.equal(await f.store.journal.receipt("P", "other", "approve-1"), undefined);
});
