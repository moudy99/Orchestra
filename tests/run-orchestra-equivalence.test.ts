import assert from "node:assert/strict";
import test from "node:test";
import { start, stored } from "./support/orchestra.ts";
import { edit, starter } from "./support/workflows.ts";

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

function customRoute() {
  return stored(
    edit(starter(), (draft) => {
      draft.entry = "requirements";
      draft.budgets = { polish: 2 };
      draft.layout = {
        requirements: { x: 0, y: 0 },
        approve: { x: 1, y: 0 },
        work: { x: 2, y: 0 },
        report: { x: 3, y: 0 },
      };
      draft.nodes = [
        {
          id: "requirements",
          label: "Requirements",
          kind: "requirements",
          assignments: [{ id: "req-1", role: "analyst", inputs: [] }],
          edges: [{ outcome: "draft", to: "approve" }],
        },
        {
          id: "approve",
          label: "Approve",
          kind: "human",
          assignments: [],
          edges: [
            { outcome: "approve", to: "work" },
            { outcome: "revise", to: "requirements", repeat: "approval" },
          ],
        },
        {
          id: "work",
          label: "Work",
          kind: "task",
          assignments: [
            {
              id: "work-1",
              role: "reporter",
              inputs: [{ from: "requirements", report: "requirements" }],
            },
          ],
          edges: [
            { outcome: "done", to: "report" },
            { outcome: "fix", to: "work", repeat: "polish" },
          ],
        },
        {
          id: "report",
          label: "Report",
          kind: "summarize",
          assignments: [
            { id: "report-1", role: "reporter", inputs: [{ from: "work", report: "task" }] },
          ],
          edges: [{ outcome: "published", to: "completed" }],
        },
      ];
    }),
  );
}

test("a custom four step route runs, and its task loop stops at the budget", () => {
  const script = {
    "n-requirements-1": { requirements: "R1 greet", openQuestions: [] },
    "n-work-1": { outcome: "fix", summary: "first pass", findings: ["F1"] },
    "n-work-2": { outcome: "fix", summary: "second pass", findings: ["F1"] },
    "n-work-3": { outcome: "fix", summary: "third pass", findings: ["F1"] },
  };
  const run = start(script, [approved, stop], { library: customRoute() });
  assert.match(String(run.stopped), /polish limit reached/);
});

test("the same custom route finishes when the task passes first time", () => {
  const script = {
    "n-requirements-1": { requirements: "R1 greet", openQuestions: [] },
    "n-work-1": { outcome: "done", summary: "all good", findings: [] },
    "n-report-1": { head: "b0", report: "Done." },
  };
  const run = start(script, [approved], { library: customRoute() });
  assert.equal(run.stopped, undefined, run.stopped);
  const result = run.result as { status: string; counters: Record<string, number> };
  assert.equal(result.status, "completed");
});
