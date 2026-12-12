import assert from "node:assert/strict";
import test from "node:test";
import { parseTeam } from "../src/adapters/team-schema.ts";
import { fullTeam } from "../src/adapters/template.ts";
import { nextModel } from "../src/domain/team.ts";
import { simulate } from "../src/simulate.ts";
import { start, revision, testing, example } from "../scripts/example.ts";

const clean = [...start, ...revision("a")];
const fail = [...start, ...revision("a", 8)];

test("requires approval of the latest draft", () => {
  assert.equal(simulate(start.slice(0, 1)).current, "confirm");
  assert.equal(simulate([start[0], { ...start[1], decision: "revise" }]).current, "interview");
  assert.equal(simulate([start[0], { ...start[1], draft: "old" }]).status, "paused");
  assert.equal(simulate([start[0], ...revision("a")]).status, "paused");
});

test("only scores above five trigger fixes, including mixed batches", () => {
  assert.equal(simulate([...start, ...revision("a", 5)]).current, "test");
  assert.equal(simulate([...start, ...revision("a", 5.1)]).current, "plan");
  const result = simulate([
    ...clean.slice(0, -2),
    { step: "review", head: "a", findings: ["x", "y"] },
    {
      step: "score",
      head: "a",
      decisions: [
        { id: "x", score: 5 },
        { id: "y", score: 9 },
      ],
    },
  ]);
  assert.deepEqual(result.fixes, ["y"]);
  assert.equal(result.current, "plan");
});

test("invalid or unscored findings never pass", () => {
  for (const score of [-1, 11, NaN])
    assert.equal(simulate([...start, ...revision("a", score)]).status, "paused");
  assert.equal(
    simulate([...fail.slice(0, -1), { step: "score", head: "a", decisions: [] }]).status,
    "paused",
  );
});

test("no old commit can be reviewed or tested again as a new revision", () => {
  assert.equal(simulate([...fail, ...revision("a")]).reason, "no new commit");
  assert.equal(simulate([...fail, ...revision("b"), ...testing("a")]).status, "paused");
  assert.equal(
    simulate([...clean.slice(0, -2), { step: "review", head: "z", findings: [] }]).reason,
    "stale review",
  );
});

test("requires complete, non-duplicated tester evidence", () => {
  const reports = testing("a")[0].reports!;
  for (const bad of [
    reports.slice(1),
    [reports[0], reports[0], reports[2]],
    [...reports.slice(0, 2), { ...reports[2], passedCoverage: false }],
  ])
    assert.equal(simulate([...clean, { step: "test", reports: bad }]).status, "paused");
});

test("one configured tester can satisfy the join", () => {
  const team = structuredClone(fullTeam);
  team.steps.find((s) => s.id === "test")!.agents = ["functional"];
  const reports = testing("a")[0].reports!.slice(0, 1);
  assert.equal(
    simulate([...clean, { step: "test", reports }], parseTeam(team)).current,
    "validate",
  );
});

test("invalid bugs permit reporting, valid bugs force plan, implementation and review", () => {
  assert.equal(simulate([...clean, ...testing("a", false)]).current, "report");
  assert.equal(simulate([...clean, ...testing("a", true)]).current, "plan");
  const result = simulate(example);
  assert.deepEqual(
    [result.status, result.reviews, result.bugs, result.head],
    ["completed", 1, 1, "c"],
  );
  assert.equal(result.trace.filter((step) => step === "review").length, 3);
  assert.equal(result.trace.filter((step) => step === "test").length, 2);
});

test("cannot complete without a current final report", () => {
  const prefix = example.slice(0, -1);
  assert.equal(simulate(prefix).status, "waiting");
  assert.equal(
    simulate([...prefix, { step: "report", head: "b", published: true }]).status,
    "paused",
  );
});

test("repeated issue and total budgets pause without claiming success", () => {
  assert.equal(simulate([...fail, ...revision("b", 7), ...revision("c", 7)]).reason, "issue limit");
  const team = structuredClone(fullTeam);
  team.limits.totalFixes = 1;
  const result = simulate(example, team);
  assert.equal(result.reason, "correction limit");
  assert.deepEqual(result.fixes, ["B1"]);
});

test("independent review, bug, step and time limits", () => {
  const team = structuredClone(fullTeam);
  team.limits.reviewFixes = team.limits.bugFixes = 1;
  assert.equal(simulate([...fail, ...revision("b", 9)], team).reason, "correction limit");
  assert.equal(
    simulate([...clean, ...testing("a", true), ...revision("b"), ...testing("b", true)], team)
      .reason,
    "correction limit",
  );
  team.limits.maxSteps = 2;
  assert.equal(simulate(clean, team).reason, "step limit");
  assert.equal(simulate([{ ...start[0], minutes: 31 }]).reason, "timeout");
  team.limits.runMinutes = 5;
  assert.equal(
    simulate(
      start.map((event) => ({ ...event, minutes: 3 })),
      team,
    ).reason,
    "timeout",
  );
});

test("rejects bypasses, unsafe role permissions and dangling model slots", () => {
  for (const change of [
    (t: typeof fullTeam) => (t.steps[1].next.approve = "completed"),
    (t: typeof fullTeam) => (t.agents.staff.permissions = "edit-and-commit"),
    (t: typeof fullTeam) => (t.agents.ux.model.primary = "missing"),
    (t: typeof fullTeam) => (t.steps[6].agents = []),
  ]) {
    const team = structuredClone(fullTeam);
    change(team);
    assert.throws(() => parseTeam(team));
  }
});

test("fallback only on classified capacity errors, never retry the same binding", () => {
  const team = structuredClone(fullTeam);
  assert.equal(nextModel(team, "planner", []), null);
  team.modelSlots.reasoning = { provider: "mock", model: "A" };
  team.modelSlots.alternate = { provider: "mock", model: "B" };
  assert.equal(nextModel(team, "planner", []), "reasoning");
  assert.equal(nextModel(team, "planner", ["reasoning"], "denied"), null);
  assert.equal(nextModel(team, "planner", ["reasoning"], "quota"), "alternate");
  assert.equal(nextModel(team, "planner", ["reasoning", "alternate"], "rate-limit"), null);
  team.modelSlots.alternate = team.modelSlots.reasoning;
  assert.equal(nextModel(team, "planner", ["reasoning"], "quota"), null);
});
