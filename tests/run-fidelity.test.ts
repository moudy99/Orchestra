import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { publishRuns, readJson, taskPath } from "../src/adapters/conductor/publish.ts";
import { extractJson, jsonObjects } from "../src/adapters/conductor/shape.ts";
import type { RunView } from "../src/adapters/conductor/view.ts";
import { interfaceMarker } from "../src/adapters/library/publish.ts";
import { parseStepDetail, resultFields } from "../extension/interface/orchestra/runs.ts";
import { start } from "./support/orchestra.ts";

const head = "c".repeat(40);
const fixed = "d".repeat(40);
const finding = {
  id: "R1",
  title: "Null name",
  evidence: "greet(null) throws",
  location: "a.ts:3",
};
const bug = { id: "BUG-1", title: "Blank page", reproduction: "Open /", evidence: "Screenshot" };
const tested = (at: string, bugs: unknown[] = [], passedCoverage = true) => ({
  head: at,
  passedCoverage,
  summary: "checked",
  bugs,
});

function upToReview(): Record<string, unknown> {
  return {
    "n-interview-1": { requirements: "Greet by name", openQuestions: [] },
    "n-plan-1": { plan: "Add greet" },
    "n-implement-1": { head, branch: "orchestra/run-1", summary: "Added greet" },
    "n-review-1": { head, findings: [finding] },
    "n-score-1": { head, decisions: [{ id: "R1", score: 9, reason: "Crashes on input" }] },
    "n-plan-2": { plan: "Guard null" },
    "n-implement-2": { head: fixed, branch: "orchestra/run-1", summary: "Guarded" },
    "n-review-2": { head: fixed, findings: [] },
  };
}

function section(brief: unknown, title: string) {
  return new RegExp("## " + title + "\\n\\n([^\\n]*)").exec(String(brief))?.[1];
}

const answer = (choice: string) => ({ value: { choice, answeredBySession: "thread" } });

test("a correction round gives the planner and the implementer each accepted finding in full", () => {
  const script = {
    ...upToReview(),
    "n-test-1-functional": tested(fixed),
    "n-test-1-ux": tested(fixed),
    "n-test-1-regression": tested(fixed),
    "n-report-1": { head: fixed, report: "Done." },
  };
  const run = start(script, []);
  const brief = (name: string) => run.calls.find((call) => call.name === name)?.options.brief;
  assert.equal(section(brief("n-plan-1"), "Accepted issues to correct"), "(none)");
  for (const name of ["n-plan-2", "n-implement-2"]) {
    const given = JSON.parse(section(brief(name), "Accepted issues to correct") ?? "") as unknown;
    assert.deepEqual(given, [{ ...finding, score: 9, reason: "Crashes on input" }], name);
  }
});

test("a bug correction carries the bug, and an inconclusive ruling shows its evidence", () => {
  const script = {
    ...upToReview(),
    "n-test-1-functional": tested(fixed, [bug]),
    "n-test-1-ux": tested(fixed),
    "n-test-1-regression": tested(fixed),
    "n-validate-1": {
      head: fixed,
      decisions: [{ id: "functional:BUG-1", verdict: "inconclusive", rationale: "Flaky" }],
    },
    "n-plan-3": new Error("stop here"),
  };
  const run = start(script, [answer("valid"), answer("stop")]);
  const body = String((run.asks[0].options.data as { body?: string }).body);
  for (const text of ["Blank page", "Open /", "Screenshot", "Flaky"])
    assert.ok(body.includes(text));
  const plan = run.calls.find((call) => call.name === "n-plan-3")?.options.brief;
  const given = JSON.parse(section(plan, "Accepted issues to correct") ?? "") as {
    reproduction?: string;
  }[];
  assert.equal(given[0].reproduction, "Open /");
});

test("a step stops after five attempts instead of asking again", () => {
  const blocked = tested(fixed, [], false);
  const retries = Object.fromEntries(
    [2, 3, 4, 5].flatMap((attempt) =>
      ["functional", "ux", "regression"].map((role) => [
        "n-test-1-try" + attempt + "-" + role,
        role === "ux" ? blocked : tested(fixed),
      ]),
    ),
  );
  const script = {
    ...upToReview(),
    "n-test-1-functional": tested(fixed),
    "n-test-1-ux": blocked,
    "n-test-1-regression": tested(fixed),
    ...retries,
  };
  const run = start(script, [answer("retry"), answer("retry"), answer("retry")]);
  assert.match(run.stopped ?? "", /incomplete test coverage: ux; retry limit/);
  assert.equal(run.asks.length, 3);
});

test("time spent on attempts that were retried counts toward the run time limit", () => {
  const script = {
    "n-interview-1": { requirements: " ", openQuestions: [] },
    "n-interview-1-try2": { requirements: " ", openQuestions: [] },
    "n-interview-1-try3": { requirements: " ", openQuestions: [] },
  };
  const run = start(script, [answer("retry"), answer("retry")], {
    extras: { minutesPerTick: 100 },
  });
  assert.match(run.stopped ?? "", /run time limit/);
});

test("every top-level object is found despite prose, stray braces and formatting slips", () => {
  const real = '{"summary":"done {ok}","findings":[{"id":"R1"}]}';
  assert.deepEqual(jsonObjects(real + "\nI returned {} for empty lists."), [JSON.parse(real), {}]);
  assert.deepEqual(extractJson(real + " :}"), JSON.parse(real));
  assert.deepEqual(extractJson('{"summary":"one\ntwo"}'), { summary: "one\ntwo" });
  assert.deepEqual(extractJson('{"s":"say \\"hi\\" {x}"}'), { s: 'say "hi" {x}' });
  assert.deepEqual(jsonObjects('Example {"a":1}, final {"a":2} then {}'), [{ a: 1 }, { a: 2 }, {}]);
  assert.equal(extractJson("{ not json }"), undefined);
});

function view(ticket: string, startedAt: number): RunView {
  return {
    schema: 1,
    ticket,
    title: ticket,
    state: "completed",
    startedAt,
    updatedAt: 9,
    steps: [],
  };
}

test("each run publishes its agents' tasks and full results beside its view", () => {
  const root = mkdtempSync(join(tmpdir(), "orchestra-fidelity-"));
  const built = join(root, "interface", "0.1.16");
  mkdirSync(built, { recursive: true });
  writeFileSync(join(built, interfaceMarker), "{}");
  const runs = join(root, "data", "runs");
  mkdirSync(join(runs, "t1"), { recursive: true });
  const requirements = "x".repeat(11_000);
  const journal = {
    schema: 1,
    ticket: "t1",
    startedAt: 1,
    issued: { "n-interview-1": { at: 1, task: "Read" }, "n-plan-1": { at: 2, task: "Read" } },
    entries: [
      { name: "n-interview-1", value: { outcome: "done", value: { requirements } }, at: 3 },
    ],
  };
  writeFileSync(join(runs, "t1.json"), JSON.stringify(journal));
  writeFileSync(taskPath(runs, "t1", "n-interview-1"), "Interview the user");
  publishRuns(root, view("t1", 1));
  const folder = join(built, "orchestra", "runs");
  const steps = readJson(join(folder, "t1.steps.json"));
  assert.deepEqual(parseStepDetail(steps, "n-interview-1"), {
    task: "Interview the user",
    result: { requirements },
  });
  assert.deepEqual(parseStepDetail(steps, "n-plan-1"), {});
  writeFileSync(join(runs, "t1.json"), "{broken");
  publishRuns(root, view("t2", 2));
  assert.deepEqual(readdirSync(folder).sort(), ["t1.json", "t1.steps.json", "t2.json"]);
});

test("a result is shown field by field with lists as bullets", () => {
  const fields = resultFields({
    head: "abc",
    findings: [{ id: "R1", title: "Bad" }],
    openQuestions: [],
  });
  assert.deepEqual(fields, [
    { label: "Head", text: "abc" },
    { label: "Findings", text: "• Id: R1\n  Title: Bad" },
    { label: "Open questions", text: "None" },
  ]);
  assert.equal(parseStepDetail({ s: { task: 5 } }, "missing"), null);
});

test("an echoed object of the right shape is not taken when the final answer is broken", () => {
  const prior = '{"head":"a","findings":[]}';
  assert.deepEqual(jsonObjects(prior + ' then {"head":"b","findings":[oops]}').slice(0, 2), [
    { head: "a", findings: [] },
    undefined,
  ]);
  const unclosed = "{".repeat(2000) + "x".repeat(1_000_000) + prior;
  const began = Date.now();
  jsonObjects(unclosed);
  assert.ok(Date.now() - began < 2000);
});
