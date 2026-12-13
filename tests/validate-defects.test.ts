import assert from "node:assert/strict";
import test from "node:test";
import {
  recordDefects,
  type DefectBatch,
  type DefectDeps,
  type DefectTransaction,
} from "../src/application/record-defects.ts";
import type { Intent } from "../src/application/ports/journal.ts";
import type { Defect } from "../src/domain/defect-decisions.ts";
import type { Observation } from "../src/domain/issues.ts";
import { splitGroup, type TestGroup } from "../src/domain/test-group.ts";

const staleSave = {
  criterionId: "c-save",
  behavior: "old value shown",
  reproduction: "save twice",
};
const observations: Observation[] = [
  { sourceId: "functional", localId: "F1", title: "Stale save", ...staleSave },
  { sourceId: "ui", localId: "U4", title: "Save shows old data", ...staleSave },
  {
    sourceId: "regression",
    localId: "R2",
    title: "Baseline layout",
    criterionId: "c-layout",
    behavior: "misaligned",
    reproduction: "open settings",
  },
];
const ok = (canonicalId: string) =>
  ({ canonicalId, decision: "valid", rationale: "reproduced", evidence: "log" }) as const;
const reject = (canonicalId: string) =>
  ({
    canonicalId,
    decision: "invalid",
    rationale: "present on baseline",
    evidence: "main run",
  }) as const;
const batch: DefectBatch = {
  links: [["functional/F1", "ui/U4"]],
  dispositions: [ok("D:functional/F1"), reject("D:regression/R2")],
};

function joined(): TestGroup {
  const group = splitGroup("G1", "V3", "H2", { functional: "a", ui: "b", regression: "c" });
  assert.ok(group);
  return { ...group, joinKey: "G1:join" };
}

function fixture(rows: readonly Observation[] = observations, group: TestGroup = joined()) {
  let saved = new Map<string, readonly Defect[]>();
  let intents: { projectId: string; intent: Intent }[] = [];
  let lock: Promise<unknown> = Promise.resolve();
  const deps: DefectDeps = {
    transact: (work) => {
      const run = lock.then(async () => {
        const draft = { saved: new Map(saved), intents: [...intents] };
        const tx: DefectTransaction = {
          group: (p, id) => (p === "P1" && id === group.groupId ? group : undefined),
          observations: (p, id) => (p === "P1" && id === group.groupId ? rows : []),
          defects: (p, id) => draft.saved.get(p + "/" + id),
          save: (p, id, defects) => void draft.saved.set(p + "/" + id, defects),
          enqueue: (projectId, intent) => void draft.intents.push({ projectId, intent }),
        };
        const result = await work(tx);
        saved = draft.saved;
        intents = draft.intents;
        return result;
      });
      lock = run.catch(() => undefined);
      return run;
    },
  };
  return {
    record: (b: DefectBatch, projectId = "P1") => recordDefects(deps, projectId, "G1", b),
    saved: () => saved.get("P1/G1"),
    intents: () => intents.map((i) => i.intent),
  };
}

test("US1 one required defect references both reproductions and the rejection keeps its rationale", async () => {
  const f = fixture();
  const result = await f.record(batch);
  assert.equal(result.kind, "routed");
  const defects = f.saved();
  assert.ok(defects);
  assert.equal(defects.length, 2);
  const [stale, baseline] = defects;
  assert.deepEqual(stale.sourceAliases, ["functional/F1", "ui/U4"]);
  assert.equal(stale.decision, "valid");
  assert.equal(stale.head, "H2");
  assert.equal(baseline.decision, "invalid");
  assert.equal(baseline.rationale, "present on baseline");
  assert.deepEqual(f.intents(), [{ id: "plan:D:functional/F1", kind: "plan" }]);
  assert.ok(result.kind === "routed");
  assert.deepEqual(result.rechecks, [
    { canonicalId: "D:functional/F1", reproduction: "save twice" },
  ]);
});

test("US2 disagreeing matches or a missing decision stay unresolved and block completion", async () => {
  for (const round of [1, 2]) {
    const f = fixture();
    const conflicting = await f.record({
      links: [
        ["functional/F1", "ui/U4"],
        ["ui/U4", "regression/R2"],
      ],
      dispositions: batch.dispositions,
    });
    assert.ok(conflicting.kind === "blocked", "round " + round);
    assert.deepEqual(
      conflicting.unresolved.filter((u) => u.reason === "conflicting").map((u) => u.ids),
      [
        ["functional/F1", "ui/U4"],
        ["ui/U4", "regression/R2"],
      ],
    );
    const undecided = await f.record({ links: batch.links, dispositions: [ok("D:functional/F1")] });
    assert.deepEqual(undecided, {
      kind: "blocked",
      unresolved: [{ ids: ["D:regression/R2"], reason: "no-decision" }],
    });
    assert.equal(f.saved(), undefined);
    assert.deepEqual(f.intents(), []);
  }
});

test("duplicate, unexpected and unexplained dispositions block the batch", async () => {
  const f = fixture();
  const result = await f.record({
    links: batch.links,
    dispositions: [
      ok("D:functional/F1"),
      ok("D:functional/F1"),
      { ...reject("D:regression/R2"), rationale: " " },
      ok("D:invented"),
    ],
  });
  assert.ok(result.kind === "blocked");
  assert.deepEqual(
    result.unresolved.map((u) => u.reason),
    ["duplicate", "unexpected", "no-rationale"],
  );
  assert.equal(f.saved(), undefined);
});

test("US3 matching titles on different criteria stay apart and two titles for one reproduction merge", async () => {
  for (const round of [1, 2]) {
    const rows: Observation[] = [
      { sourceId: "functional", localId: "F1", title: "Save broken", ...staleSave },
      {
        sourceId: "ui",
        localId: "U1",
        title: "Save broken",
        criterionId: "c-a11y",
        behavior: "no focus ring",
        reproduction: "tab to save",
      },
      { sourceId: "regression", localId: "R9", title: "Old data after saving", ...staleSave },
    ];
    const f = fixture(rows);
    const forced = await f.record({
      links: [["functional/F1", "ui/U1"]],
      dispositions: [ok("D:regression/R9")],
    });
    assert.ok(forced.kind === "blocked");
    assert.equal(forced.unresolved[0].reason, "incompatible");

    const result = await f.record({
      links: [["functional/F1", "regression/R9"]],
      dispositions: [ok("D:functional/F1"), { ...ok("D:ui/U1"), rationale: "minor but real" }],
    });
    assert.ok(result.kind === "routed", "round " + round);
    const defects = f.saved();
    assert.ok(defects);
    assert.equal(defects.length, 2);
    assert.deepEqual(defects.flatMap((d) => d.sourceAliases).sort(), [
      "functional/F1",
      "regression/R9",
      "ui/U1",
    ]);
    assert.deepEqual(
      f.intents().map((i) => i.id),
      ["plan:D:functional/F1", "plan:D:ui/U1"],
      "a valid low-impact defect returns to planning",
    );
  }
});

test("a repeated batch returns the recorded defects without new intents", async () => {
  const f = fixture();
  await f.record(batch);
  const again = await f.record({ links: [], dispositions: [] });
  assert.ok(again.kind === "already-recorded");
  assert.equal(again.defects.length, 2);
  assert.equal(f.intents().length, 1);
});

test("an unjoined group, another project and unknown references are refused", async () => {
  const waiting = fixture(observations, { ...joined(), joinKey: null });
  assert.deepEqual(await waiting.record(batch), { kind: "not-joined" });
  const f = fixture();
  assert.deepEqual(await f.record(batch, "P2"), { kind: "not-found" });
  const unknown = await f.record({ links: [["functional/F1", "x/forged"]], dispositions: [] });
  assert.ok(unknown.kind === "blocked");
  assert.equal(unknown.unresolved[0].reason, "unknown");
  await f.record(batch);
  const defects = f.saved();
  assert.ok(defects);
  assert.ok(!JSON.stringify(defects).includes("Stale save"), "titles are not stored");
});
