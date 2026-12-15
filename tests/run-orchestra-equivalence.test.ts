import assert from "node:assert/strict";
import test from "node:test";
import { start } from "./support/orchestra.ts";

const approved = { value: { choice: "approve", answeredBySession: "session-1" } };
const stop = { value: { choice: "stop" }, answeredBySession: "session-1" };
const first = "c".repeat(40);
const second = "d".repeat(40);

const head = (value: string) => ({
  "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
  "n-plan-1": { plan: "Add a greeting" },
  "n-implement-1": { head: value, branch: "orchestra/run-1", summary: "Added a greeting" },
});

const testers = (value: string, bugs: unknown[] = []) => ({
  "n-test-1-functional": { head: value, passedCoverage: true, summary: "ok", bugs },
  "n-test-1-ux": { head: value, passedCoverage: true, summary: "n/a", bugs: [] },
  "n-test-1-regression": { head: value, passedCoverage: true, summary: "ok", bugs: [] },
});

test("a review correction runs the loop once and still finishes", () => {
  const script = {
    ...head(first),
    "n-review-1": {
      head: first,
      findings: [{ id: "R1", title: "gap", evidence: "e", location: "l" }],
    },
    "n-score-1": { head: first, decisions: [{ id: "R1", score: 8, reason: "needed" }] },
    "n-plan-2": { plan: "Fix R1" },
    "n-implement-2": { head: second, branch: "orchestra/run-1", summary: "Fixed R1" },
    "n-review-2": { head: second, findings: [] },
    "n-score-2": { head: second, decisions: [] },
    ...testers(second),
    "n-validate-1": { head: second, decisions: [] },
    "n-report-1": { head: second, report: "Done." },
  };
  const run = start(script, [approved]);
  assert.equal(run.stopped, undefined, run.stopped);
  const result = run.result as {
    status: string;
    head: string;
    fixes: number;
    counters: Record<string, number>;
  };
  assert.equal(result.status, "completed");
  assert.equal(result.head, second);
  assert.equal(result.fixes, 1);
  assert.equal(result.counters.reviewFixes, 1);
});

test("incomplete test coverage holds the step and stops when the second attempt fails too", () => {
  const script = {
    ...head(first),
    "n-review-1": { head: first, findings: [] },
    "n-score-1": { head: first, decisions: [] },
    "n-test-1-functional": {
      head: first,
      passedCoverage: false,
      summary: "could not run",
      bugs: [],
    },
    "n-test-1-ux": { head: first, passedCoverage: true, summary: "n/a", bugs: [] },
    "n-test-1-regression": { head: first, passedCoverage: true, summary: "ok", bugs: [] },
    "n-test-1-try2-functional": {
      head: first,
      passedCoverage: false,
      summary: "could not run",
      bugs: [],
    },
    "n-test-1-try2-ux": { head: first, passedCoverage: true, summary: "n/a", bugs: [] },
    "n-test-1-try2-regression": { head: first, passedCoverage: true, summary: "ok", bugs: [] },
  };
  const run = start(script, [approved, stop]);
  assert.match(String(run.stopped), /incomplete test coverage: functional/);
});

test("the review allowance stops a run that keeps correcting", () => {
  const heads = [first, second, "e".repeat(40), "f".repeat(40), "9".repeat(40)];
  const script: Record<string, unknown> = {
    "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
    "n-plan-1": { plan: "Add a greeting" },
    "n-implement-1": { head: heads[0], branch: "orchestra/run-1", summary: "one" },
  };
  for (let round = 1; round <= 4; round++) {
    const value = heads[round - 1];
    script["n-review-" + round] = {
      head: value,
      findings: [{ id: "R" + round, title: "gap", evidence: "e", location: "l" }],
    };
    script["n-score-" + round] = {
      head: value,
      decisions: [{ id: "R" + round, score: 9, reason: "needed" }],
    };
    script["n-plan-" + (round + 1)] = { plan: "Fix R" + round };
    script["n-implement-" + (round + 1)] = {
      head: heads[round],
      branch: "orchestra/run-1",
      summary: "round " + round,
    };
  }
  const run = start(script, [approved, stop]);
  assert.match(String(run.stopped), /reviewFixes limit reached/);
});
