import assert from "node:assert/strict";
import test from "node:test";
import type { Change, JournalEvent } from "../src/application/ports/journal.ts";
import { fold, genesis } from "../src/application/run.ts";
import { checkAction, projectWorkflow, type WorkflowContext } from "../src/application/views.ts";
import type { Barrier, Mode } from "../src/domain/control.ts";
import { splitGroup, acceptReport, type TestGroup } from "../src/domain/test-group.ts";
import {
  pinVisit,
  selectedVisit,
  switchLayout,
  type WorkflowSelection,
} from "../src/presentation/run/workflow-selection.ts";

const changes: Change[] = [
  { type: "started", cursor: "interview" },
  { type: "advanced", to: "plan", intents: [{ id: "plan-1", kind: "plan" }] },
  { type: "settled", intentId: "plan-1" },
  { type: "advanced", to: "score", intents: [{ id: "score-1", kind: "score" }] },
  { type: "settled", intentId: "score-1" },
  { type: "counted", counter: "reviewFixes" },
  { type: "advanced", to: "plan", intents: [{ id: "plan-2", kind: "plan" }] },
  { type: "settled", intentId: "plan-2" },
  { type: "counted", counter: "reviewFixes" },
  { type: "advanced", to: "plan", intents: [{ id: "plan-3", kind: "plan" }] },
  { type: "settled", intentId: "plan-3" },
  {
    type: "advanced",
    to: "test",
    intents: [
      { id: "test-functional/a1", kind: "test" },
      { id: "test-ux/a1", kind: "test" },
    ],
  },
];

function journal(list: readonly Change[], runId = "R"): JournalEvent[] {
  return list.map((change, i) => ({ runId, sequence: i + 1, from: "fixture", change }));
}

function snapshotOf(events: readonly JournalEvent[], context: Partial<WorkflowContext> = {}) {
  const state = fold(genesis("P", "R"), events);
  return projectWorkflow(state, events, {
    limits: { reviewFixes: 3 },
    head: "H3",
    actorId: "owner",
    ownerId: "owner",
    ...context,
  });
}

function barrier(mode: Mode, unsettledKeys: readonly string[] = []): Barrier {
  return {
    runId: "R",
    version: 1,
    actorId: "owner",
    requestId: "c1",
    mode,
    unsettledKeys,
    resumed: [],
  };
}

function testGroup(): TestGroup {
  const group = splitGroup("g1", "R/12", "H3", { "test-functional": "a1", "test-ux": "a1" });
  assert.ok(group);
  const joined = acceptReport(group, {
    assignmentId: "test-functional",
    attemptId: "a1",
    reportDigest: "sha256:f",
    outcome: "passed",
    head: "H3",
  });
  assert.equal(joined.kind, "accepted");
  return joined.group;
}

test("US4: an earlier Planner visit stays selected while graph and list agree on live work", () => {
  const snapshot = snapshotOf(journal(changes));
  const plans = snapshot.visits.filter((v) => v.nodeId === "plan");
  assert.deepEqual(
    plans.map((v) => [v.visitId, v.round]),
    [
      ["R/2", 1],
      ["R/7", 2],
      ["R/10", 3],
    ],
  );
  let selection: WorkflowSelection = pinVisit({ layout: "graph" }, "R/2");
  const graph = selectedVisit(snapshot, selection);
  selection = switchLayout(selection, "list");
  assert.deepEqual([selectedVisit(snapshot, selection), selection.layout], [graph, "list"]);
  assert.deepEqual([graph?.operationKeys, graph?.attemptIds], [["plan-1"], []]);
  assert.deepEqual(
    [snapshot.current, snapshot.active, snapshot.head, snapshot.remaining],
    ["R/12", ["test-functional/a1", "test-ux/a1"], "H3", { reviewFixes: 1 }],
  );
  assert.deepEqual(snapshot.allowedActions, ["pause", "cancel"]);
});

for (const round of [1, 2]) {
  test(
    "US5 round " + round + ": an unavailable action names what it waits for and sends nothing",
    () => {
      const events = journal(changes);
      let sent = 0;
      const request = (snapshot: ReturnType<typeof snapshotOf>, action: "resume" | "join") => {
        const checked = checkAction(snapshot, action);
        if (checked.ok) sent++;
        return checked;
      };
      const pausing = snapshotOf(events, { barrier: barrier("pausing", ["test-ux/a1"]) });
      const before = structuredClone(pausing);
      assert.deepEqual(request(pausing, "resume"), {
        ok: false,
        action: "resume",
        reason: "pause-pending",
        assignments: ["test-ux/a1"],
      });
      const waiting = snapshotOf(events, { group: testGroup() });
      assert.deepEqual(request(waiting, "join"), {
        ok: false,
        action: "join",
        reason: "missing-testers",
        assignments: ["test-ux"],
      });
      assert.equal(sent, 0);
      assert.deepEqual(pausing, before);
      assert.deepEqual(
        checkAction(snapshotOf(events, { barrier: barrier("cancelled") }), "resume").ok,
        false,
      );
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US6 " + round + ": live progress never moves a pinned earlier visit", () => {
    const first = snapshotOf(journal(changes));
    const selection = pinVisit({ layout: "graph" }, "R/2");
    const later = snapshotOf(
      journal([
        ...changes,
        { type: "counted", counter: "reviewFixes" },
        { type: "advanced", to: "plan", intents: [{ id: "plan-4", kind: "plan" }] },
      ]),
    );
    const listed = switchLayout(selection, "list");
    const current = later.visits.find((v) => v.visitId === later.current);
    assert.deepEqual([current?.nodeId, current?.round], ["plan", 4]);
    for (const view of [selection, listed])
      assert.deepEqual(selectedVisit(later, view), selectedVisit(first, selection));
    assert.equal(selectedVisit(later, pinVisit(listed, undefined))?.visitId, later.current);
  });
}

test("review: join is never offered and a joined group waits for nobody", () => {
  const events = journal(changes);
  const group = testGroup();
  const full = acceptReport(group, {
    assignmentId: "test-ux",
    attemptId: "a1",
    reportDigest: "sha256:u",
    outcome: "passed",
    head: "H3",
  });
  assert.equal(full.kind, "accepted");
  for (const mode of ["running", "paused", "cancelled"] as const) {
    const snapshot = snapshotOf(events, { barrier: barrier(mode), group: full.group });
    assert.ok(!snapshot.allowedActions.includes("join"));
    assert.deepEqual(snapshot.waitingFor.join, []);
    assert.deepEqual(checkAction(snapshot, "join"), {
      ok: false,
      action: "join",
      reason: "not-available",
      assignments: [],
    });
  }
});

test("review: controls follow the engine for owners, pauses without unsettled work and other actors", () => {
  const events = journal(changes);
  assert.deepEqual(snapshotOf(events, { barrier: barrier("pausing", []) }).allowedActions, [
    "resume",
    "cancel",
  ]);
  assert.deepEqual(snapshotOf(events, { barrier: barrier("paused") }).allowedActions, [
    "resume",
    "cancel",
  ]);
  assert.deepEqual(snapshotOf(events, { barrier: barrier("cancelled") }).allowedActions, []);
  assert.deepEqual(snapshotOf(events, { actorId: "guest" }).allowedActions, []);
  assert.deepEqual(snapshotOf(events, { ownerId: undefined }).allowedActions, []);
});

test("review: visits report attempt IDs separately from operation keys", () => {
  const snapshot = snapshotOf(journal(changes), {
    attempts: { "test-ux/a1": ["ux-attempt-1", "ux-attempt-2"] },
  });
  const testing = snapshot.visits.find((v) => v.nodeId === "test");
  assert.deepEqual(
    [testing?.operationKeys, testing?.attemptIds],
    [
      ["test-functional/a1", "test-ux/a1"],
      ["ux-attempt-1", "ux-attempt-2"],
    ],
  );
});

test("review: replayed, future and out-of-order journal events never add visits", () => {
  const events = journal(changes);
  const state = fold(genesis("P", "R"), events);
  const context = { limits: { reviewFixes: 3 }, head: "H3", actorId: "owner", ownerId: "owner" };
  const future: JournalEvent = {
    runId: "R",
    sequence: events.length + 1,
    from: "fixture",
    change: { type: "advanced", to: "done", intents: [] },
  };
  const noisy = [...events.slice(6), ...events, ...events.slice(0, 6), future].reverse();
  assert.deepEqual(projectWorkflow(state, noisy, context), projectWorkflow(state, events, context));
  const conflict = { ...events[1], change: { type: "started", cursor: "elsewhere" } as const };
  assert.throws(() => projectWorkflow(state, [...events, conflict], context), /sequence 2/);
});

test("SC-010: visits reopen with the same IDs and ignore another run", () => {
  const events = journal(changes);
  const reconnect = [...events.slice(0, 5), ...journal(changes, "other"), ...events.slice(5)];
  assert.deepEqual(
    projectWorkflow(fold(genesis("P", "R"), events), reconnect, {
      limits: { reviewFixes: 3 },
      head: "H3",
      actorId: "owner",
    }).visits,
    snapshotOf(events).visits,
  );
  assert.deepEqual(snapshotOf(events), snapshotOf(events));
});
