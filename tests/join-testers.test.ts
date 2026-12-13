import assert from "node:assert/strict";
import test from "node:test";
import { joinTests, retryTester } from "../src/application/join-tests.ts";
import {
  cancelSlot,
  outstanding,
  splitGroup,
  verdict,
  type Arrival,
  type TestGroup,
} from "../src/domain/test-group.ts";
import { groupStore } from "./support/test-group.ts";

const testers = ["functional", "ui", "regression"] as const;

function group(): TestGroup {
  const split = splitGroup("G1", "V3", "H2", {
    functional: "A-functional",
    ui: "A-ui",
    regression: "A-regression",
  });
  assert.ok(split);
  return split;
}

function arrival(assignmentId: string, overrides: Partial<Arrival> = {}): Arrival {
  return {
    assignmentId,
    attemptId: "A-" + assignmentId,
    reportDigest: "sha256:" + assignmentId,
    outcome: "passed",
    head: "H2",
    ...overrides,
  };
}

function fixture(seed = group()) {
  const store = groupStore();
  store.seed("P1", seed);
  const deliver = (a: Arrival) => joinTests(store.deps, "P1", "G1", a);
  return { store, deliver };
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]];
  return items.flatMap((item, i) =>
    permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]),
  );
}

test("US1 three unique reports produce one validation request after UI finishes", async () => {
  const f = fixture();
  assert.equal((await f.deliver(arrival("regression"))).kind, "accepted");
  assert.equal((await f.deliver(arrival("functional"))).kind, "accepted");
  assert.equal((await f.deliver(arrival("functional"))).kind, "duplicate");
  assert.deepEqual(f.store.intents("P1"), []);
  const last = await f.deliver(arrival("ui"));
  assert.ok(last.kind === "accepted" && last.joined);
  assert.deepEqual(f.store.intents("P1"), [{ id: "G1:join", kind: "validate" }]);
  const stored = f.store.group("P1", "G1");
  assert.ok(stored);
  assert.equal(stored.acceptedReports.length, 3);
  assert.equal(verdict(stored), "passed");
});

test("every completion order joins exactly once", async () => {
  for (const order of permutations(testers)) {
    const f = fixture();
    const joined = [];
    for (const id of order) {
      const result = await f.deliver(arrival(id));
      joined.push(result.kind === "accepted" && result.joined);
    }
    assert.deepEqual(joined, [false, false, true], order.join(","));
    assert.equal(f.store.intents("P1").length, 1);
  }
});

test("two last reports racing reserve a single join", async () => {
  const f = fixture();
  await f.deliver(arrival("regression"));
  const results = await Promise.all([f.deliver(arrival("functional")), f.deliver(arrival("ui"))]);
  assert.equal(results.filter((r) => r.kind === "accepted" && r.joined).length, 1);
  assert.equal(f.store.intents("P1").length, 1);
});

test("a single tester group joins on its only report", async () => {
  const single = splitGroup("G1", "V3", "H2", { functional: "A-functional" });
  assert.ok(single);
  assert.equal(splitGroup("G0", "V3", "H2", {}), undefined);
  const f = fixture(single);
  const result = await f.deliver(arrival("functional"));
  assert.ok(result.kind === "accepted" && result.joined);
});

test("a completed test finding bugs is distinct from a blocked test", async () => {
  const f = fixture();
  await f.deliver(arrival("functional", { outcome: "bugs" }));
  await f.deliver(arrival("regression"));
  const partial = f.store.group("P1", "G1");
  assert.ok(partial);
  assert.equal(verdict(partial), undefined);
  await f.deliver(arrival("ui"));
  const bugs = f.store.group("P1", "G1");
  assert.ok(bugs);
  assert.equal(verdict(bugs), "bugs");

  const g = fixture();
  await g.deliver(arrival("functional", { outcome: "bugs" }));
  await g.deliver(arrival("regression", { outcome: "blocked" }));
  await g.deliver(arrival("ui"));
  const blocked = g.store.group("P1", "G1");
  assert.ok(blocked);
  assert.equal(verdict(blocked), "blocked");
});

test("US2 a UI reply for H1 or a cancelled UI leaves UI outstanding without discarding successes", async () => {
  for (const round of [1, 2]) {
    const stale = fixture();
    assert.deepEqual(await stale.deliver(arrival("ui", { head: "H1" })), {
      kind: "refused",
      reason: "stale-head",
    });
    await stale.deliver(arrival("functional"));
    await stale.deliver(arrival("regression"));
    const waiting = stale.store.group("P1", "G1");
    assert.ok(waiting);
    assert.deepEqual(outstanding(waiting), ["ui"], "round " + round);
    assert.equal(waiting.acceptedReports.length, 2);
    assert.deepEqual(stale.store.intents("P1"), []);

    const cancelled = fixture(cancelSlot(group(), "ui"));
    await cancelled.deliver(arrival("functional"));
    await cancelled.deliver(arrival("regression"));
    assert.deepEqual(await cancelled.deliver(arrival("ui")), {
      kind: "refused",
      reason: "cancelled",
    });
    const held = cancelled.store.group("P1", "G1");
    assert.ok(held);
    assert.deepEqual(outstanding(held), ["ui"]);
    assert.equal(held.acceptedReports.length, 2);
    assert.deepEqual(cancelled.store.intents("P1"), []);
    assert.deepEqual(
      await retryTester(cancelled.store.deps, "P1", "G1", {
        assignmentId: "ui",
        attemptId: "A-ui-2",
      }),
      {
        ok: false,
        reason: "cancelled",
      },
    );
    assert.equal(cancelled.store.group("P1", "G1")?.slots.ui.cancelled, true);
    assert.deepEqual(await cancelled.deliver(arrival("ui", { attemptId: "A-ui-2" })), {
      kind: "refused",
      reason: "cancelled",
    });
    assert.deepEqual(cancelled.store.intents("P1"), []);

    const reopened = await retryTester(cancelled.store.deps, "P1", "G1", {
      assignmentId: "ui",
      attemptId: "A-ui-3",
      reopen: true,
    });
    assert.ok(reopened.ok);
    assert.deepEqual(reopened.group.slots.ui, { attemptId: "A-ui-3", cancelled: false });
    assert.equal(reopened.group.acceptedReports.length, 2, "siblings are kept");
    const joined = await cancelled.deliver(arrival("ui", { attemptId: "A-ui-3" }));
    assert.ok(joined.kind === "accepted" && joined.joined);
    assert.equal(cancelled.store.intents("P1").length, 1);
  }
});

test("a completed sibling is never replaced by a different report", async () => {
  const f = fixture();
  await f.deliver(arrival("functional"));
  assert.deepEqual(await f.deliver(arrival("functional", { reportDigest: "sha256:other" })), {
    kind: "refused",
    reason: "conflict",
  });
  assert.deepEqual(
    await retryTester(f.store.deps, "P1", "G1", {
      assignmentId: "functional",
      attemptId: "A-functional-2",
    }),
    {
      ok: false,
      reason: "completed",
    },
  );
  assert.equal(f.store.group("P1", "G1")?.acceptedReports[0].reportDigest, "sha256:functional");
});

test("US3 a selective retry preserves siblings and refuses the late old reply", async () => {
  for (const round of [1, 2]) {
    const f = fixture();
    await f.deliver(arrival("functional"));
    await f.deliver(arrival("regression"));
    const before = JSON.stringify(f.store.group("P1", "G1")?.acceptedReports);
    const retried = await retryTester(f.store.deps, "P1", "G1", {
      assignmentId: "ui",
      attemptId: "A-ui-2",
    });
    assert.ok(retried.ok, "round " + round);
    assert.deepEqual(await f.deliver(arrival("ui")), { kind: "refused", reason: "stale-attempt" });
    const fresh = await f.deliver(
      arrival("ui", { attemptId: "A-ui-2", reportDigest: "sha256:ui-2" }),
    );
    assert.ok(fresh.kind === "accepted" && fresh.joined);
    const after = f.store.group("P1", "G1")?.acceptedReports;
    assert.equal(JSON.stringify(after?.slice(0, 2)), before);
    assert.deepEqual(f.store.intents("P1"), [{ id: "G1:join", kind: "validate" }]);
  }
});

test("a restart between acceptance and notification keeps one join", async () => {
  const f = fixture();
  await f.deliver(arrival("functional"));
  await f.deliver(arrival("regression"));
  f.store.crashAfterCommit();
  await assert.rejects(f.deliver(arrival("ui")), /restart/);
  assert.equal((await f.deliver(arrival("ui"))).kind, "duplicate");
  assert.equal(f.store.intents("P1").length, 1);
});

test("unknown slots, other projects and reopened groups disclose nothing extra", async () => {
  const f = fixture();
  assert.deepEqual(await f.deliver(arrival("constructor")), {
    kind: "refused",
    reason: "unknown-slot",
  });
  assert.deepEqual(await joinTests(f.store.deps, "P2", "G1", arrival("ui")), { kind: "not-found" });
  await f.deliver(arrival("functional"));
  assert.deepEqual(f.store.intents("P2"), []);
  const reopened = f.store.group("P1", "G1");
  assert.ok(reopened);
  assert.deepEqual(Object.keys(reopened.acceptedReports[0]).sort(), [
    "assignmentId",
    "attemptId",
    "outcome",
    "reportDigest",
  ]);
});
