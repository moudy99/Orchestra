import assert from "node:assert/strict";
import test from "node:test";
import { decodeScores } from "../src/adapters/contracts/scores.ts";
import { fullTeam } from "../src/adapters/template.ts";
import {
  recordScores,
  type EvaluationRecord,
  type Review,
  type ScoreDeps,
} from "../src/application/record-scores.ts";
import { simulate } from "../src/simulate.ts";
import { example } from "../scripts/example.ts";

const D = "sha256:" + "d".repeat(64);

function fixture(
  review: Review | null = {
    reviewId: "REV",
    head: "H1",
    findingIds: ["R1", "R2", "R3"],
    reportDigest: D,
  },
) {
  const records: EvaluationRecord[] = [];
  const deps: ScoreDeps = {
    review: (p, r, id) =>
      p === "P" && r === "run" && review?.reviewId === id ? review : undefined,
    recorded: (p, r, id) =>
      records.find((x) => x.projectId === p && x.runId === r && x.reviewId === id),
    record: (record) => void records.push(record),
    fixAbove: fullTeam.reviewFixAbove,
  };
  return { records, deps };
}

function scores(entries: [string, unknown][], head = "H1") {
  const decoded = decodeScores({
    protocol: 1,
    reviewId: "REV",
    head,
    scores: entries.map(([id, score]) => ({ id, score, reason: "because " + id, evidence: "e" })),
  });
  assert.ok(decoded);
  return decoded;
}

test("US1 scores 5, 5.1 and 10 in reverse order route R2 and R3 in review order", () => {
  const f = fixture();
  const proposal = recordScores(
    f.deps,
    "P",
    "run",
    scores([
      ["R3", 10],
      ["R2", 5.1],
      ["R1", 5],
    ]),
  );
  assert.deepEqual(proposal, { kind: "correction", issueIds: ["R2", "R3"], advisoryIds: ["R1"] });
  assert.equal(f.records.length, 1);
  assert.equal(f.records[0].reportDigest, D);
  assert.deepEqual(
    f.records[0].dispositions.map((d) => [d.id, d.score, d.required, d.reason]),
    [
      ["R1", 5, false, "because R1"],
      ["R2", 5.1, true, "because R2"],
      ["R3", 10, true, "because R3"],
    ],
  );
});

test("US2 missing, repeated or stale scores pause and identify the evidence", () => {
  for (let run = 0; run < 2; run++) {
    const cases = [
      [
        scores([
          ["R1", 6],
          ["R2", 6],
        ]),
        { reason: "incomplete", missing: ["R3"] },
      ],
      [
        scores([
          ["R1", 6],
          ["R2", 6],
          ["R2", 6],
        ]),
        { reason: "incomplete", missing: ["R3"], duplicate: ["R2"] },
      ],
      [
        scores([
          ["R1", 6],
          ["R2", 6],
          ["R9", 6],
        ]),
        { reason: "incomplete", unexpected: ["R9"] },
      ],
      [
        scores(
          [
            ["R1", 6],
            ["R2", 6],
            ["R3", 6],
          ],
          "H0",
        ),
        { reason: "stale" },
      ],
    ] as const;
    for (const [evaluation, expected] of cases) {
      const f = fixture();
      const proposal = recordScores(f.deps, "P", "run", evaluation);
      assert.equal(proposal.kind, "pause");
      for (const [key, value] of Object.entries(expected))
        assert.deepEqual((proposal as Record<string, unknown>)[key], value, key);
      assert.equal(f.records.length, 0);
    }
  }
});

test("US3 boundaries: 0, 5 and 10 accepted, -1, 11 and non-numbers rejected, no rounding", () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture({
      reviewId: "REV",
      head: "H1",
      findingIds: ["A", "B", "C", "D"],
      reportDigest: D,
    });
    assert.deepEqual(
      recordScores(
        f.deps,
        "P",
        "run",
        scores([
          ["A", 0],
          ["B", 5],
          ["C", 5.0000001],
          ["D", 10],
        ]),
      ),
      { kind: "correction", issueIds: ["C", "D"], advisoryIds: ["A", "B"] },
    );
    for (const bad of [-1, 11, "7", Number.NaN, Infinity, null])
      assert.equal(
        decodeScores({
          protocol: 1,
          reviewId: "REV",
          head: "H1",
          scores: [{ id: "A", score: bad, reason: "r", evidence: "e" }],
        }),
        undefined,
        String(bad),
      );
    assert.equal(
      decodeScores({
        protocol: 1,
        reviewId: "REV",
        head: "H1",
        scores: [{ id: "A", score: 6, reason: "   ", evidence: "e" }],
      }),
      undefined,
    );
  }
});

test("REV-001 unvalidated out-of-range scores pause without routing or recording", () => {
  for (const bad of [Number.NaN, -1, 11, Number.POSITIVE_INFINITY]) {
    const f = fixture();
    const evaluation = {
      reviewId: "REV",
      head: "H1",
      scores: [
        { id: "R1", score: bad, reason: "r", evidence: "e" },
        { id: "R2", score: 6, reason: "r", evidence: "e" },
        { id: "R3", score: 7, reason: "r", evidence: "e" },
      ],
    };
    assert.deepEqual(recordScores(f.deps, "P", "run", evaluation), {
      kind: "pause",
      reason: "out-of-range",
    });
    assert.equal(f.records.length, 0);
  }
});

test("an explicitly empty review clears and an absent review pauses", () => {
  const empty = fixture({ reviewId: "REV", head: "H1", findingIds: [], reportDigest: D });
  assert.deepEqual(recordScores(empty.deps, "P", "run", scores([])), {
    kind: "clear",
    advisoryIds: [],
  });
  assert.equal(empty.records.length, 1);
  const absent = fixture(null);
  assert.deepEqual(recordScores(absent.deps, "P", "run", scores([])), {
    kind: "pause",
    reason: "absent-review",
  });
  assert.equal(absent.records.length, 0);
});

test("all-advisory scores clear the review and keep every decision", () => {
  const f = fixture();
  assert.deepEqual(
    recordScores(
      f.deps,
      "P",
      "run",
      scores([
        ["R1", 1],
        ["R2", 5],
        ["R3", 3],
      ]),
    ),
    { kind: "clear", advisoryIds: ["R1", "R2", "R3"] },
  );
  assert.equal(f.records[0].dispositions.length, 3);
});

test("a second evaluation of the same review is refused and the first is kept", () => {
  const f = fixture();
  const first = scores([
    ["R1", 9],
    ["R2", 9],
    ["R3", 9],
  ]);
  recordScores(f.deps, "P", "run", first);
  assert.deepEqual(
    recordScores(
      f.deps,
      "P",
      "run",
      scores([
        ["R1", 1],
        ["R2", 1],
        ["R3", 1],
      ]),
    ),
    { kind: "pause", reason: "already-scored" },
  );
  assert.equal(f.records.length, 1);
  assert.ok(f.records[0].dispositions.every((d) => d.required));
  assert.deepEqual(recordScores(f.deps, "Q", "run", first), {
    kind: "pause",
    reason: "absent-review",
  });
});

test("the existing simulator still completes with the extracted coverage check", () => {
  const result = simulate(example);
  assert.equal(result.status, "completed");
});
