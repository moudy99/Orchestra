import assert from "node:assert/strict";
import test from "node:test";
import { advance, startRun, type GraphRun, type Outcome } from "../src/domain/graph-run.ts";
import { indexGraph, type Graph } from "../src/domain/graph.ts";
import { freezeRevision } from "../src/domain/revision.ts";
import { edit, hash, starter } from "./support/workflows.ts";

const base = "a".repeat(40);

function graphOf(): Graph {
  const frozen = freezeRevision(starter(), hash);
  assert.ok(frozen.ok);
  return indexGraph(frozen.revision);
}

function next(graph: Graph, run: GraphRun, outcome: Outcome): GraphRun {
  const moved = advance(graph, run, outcome);
  assert.equal(moved.kind, "next", JSON.stringify(moved));
  assert.ok(moved.kind === "next");
  return moved.run;
}

function outcome(node: string, name: string, extra: Partial<Outcome> = {}): Outcome {
  return { node, outcome: name, ...extra };
}

function runToReview(graph: Graph) {
  const start = startRun(graph.revision.entry, base);
  const drafted = next(graph, start, outcome("interview", "draft", { draft: "d1" }));
  assert.equal(drafted.node, "confirm");
  const approved = next(graph, drafted, outcome("confirm", "approve", { draft: "d1" }));
  assert.equal(approved.node, "plan");
  const planned = next(graph, approved, outcome("plan", "ready"));
  const head = "b".repeat(40);
  const written = next(graph, planned, outcome("implement", "committed", { head }));
  assert.equal(written.node, "review");
  return written;
}

test("a run with no base commit numbers its changes itself and accepts any reported head", () => {
  const graph = graphOf();
  const start = startRun(graph.revision.entry, "");
  const drafted = next(graph, start, outcome("interview", "draft", { draft: "d1" }));
  const approved = next(graph, drafted, outcome("confirm", "approve", { draft: "d1" }));
  const planned = next(graph, approved, outcome("plan", "ready"));
  const written = next(graph, planned, outcome("implement", "committed"));
  assert.deepEqual([written.head, written.commits], ["change-1", ["change-1"]]);
  const found = { head: "none", issues: ["R1"] };
  const inspected = next(graph, written, outcome("review", "reviewed", found));
  const scored = next(graph, inspected, outcome("score", "fix", found));
  const replanned = next(graph, scored, outcome(scored.node, "ready"));
  const rewritten = next(graph, replanned, outcome("implement", "committed"));
  assert.deepEqual(rewritten.commits, ["change-1", "change-2"]);
});

test("a run walks the starter graph from the request to completion", () => {
  const graph = graphOf();
  const reviewed = runToReview(graph);
  const head = reviewed.head;
  const inspected = next(graph, reviewed, outcome("review", "reviewed", { head, issues: [] }));
  assert.equal(inspected.node, "score");
  const scored = next(graph, inspected, outcome("score", "pass", { head, issues: [] }));
  assert.equal(scored.node, "test");
  const tested = next(graph, scored, outcome("test", "collected", { head, issues: [] }));
  assert.equal(tested.node, "validate");
  const decided = next(graph, tested, outcome("validate", "pass", { head, issues: [] }));
  assert.equal(decided.node, "report");
  const done = advance(graph, decided, outcome("report", "published", { head }));
  assert.equal(done.kind, "final");
  assert.ok(done.kind === "final");
  assert.equal(done.status, "completed");
  assert.equal(done.run.head, head);
  assert.equal(done.run.commits.length, 1);
});

test("an approval for a draft that changed is held, not routed", () => {
  const graph = graphOf();
  const start = startRun(graph.revision.entry, base);
  const drafted = next(graph, start, outcome("interview", "draft", { draft: "d1" }));
  const moved = advance(graph, drafted, outcome("confirm", "approve", { draft: "d2" }));
  assert.equal(moved.kind, "hold");
  assert.ok(moved.kind === "hold");
  assert.equal(moved.reason, "stale confirmation");
});

test("the writer must report a commit the run has not seen", () => {
  const graph = graphOf();
  const reviewed = runToReview(graph);
  const again = advance(
    graph,
    { ...reviewed, node: "implement" },
    outcome("implement", "committed", { head: reviewed.head }),
  );
  assert.equal(again.kind, "hold");
  assert.ok(again.kind === "hold");
  assert.equal(again.reason, "no new commit");
});

test("a report about a head the run does not hold is held as stale", () => {
  const graph = graphOf();
  const reviewed = runToReview(graph);
  const moved = advance(graph, reviewed, outcome("review", "reviewed", { head: base, issues: [] }));
  assert.equal(moved.kind, "hold");
  assert.ok(moved.kind === "hold");
  assert.equal(moved.reason, "stale head");
});

test("a correction charges its counter and its issues, then runs again", () => {
  const graph = graphOf();
  const reviewed = runToReview(graph);
  const head = reviewed.head;
  const inspected = next(graph, reviewed, outcome("review", "reviewed", { head, issues: ["R1"] }));
  const fixing = next(graph, inspected, outcome("score", "fix", { head, issues: ["R1"] }));
  assert.equal(fixing.node, "plan");
  assert.equal(fixing.counters.reviewFixes, 1);
  assert.equal(fixing.fixes, 1);
  assert.equal(fixing.perIssue.R1, 1);
  assert.deepEqual(fixing.pending, ["R1"]);
});

test("the review allowance stops a run that keeps correcting", () => {
  const graph = graphOf();
  let run = runToReview(graph);
  for (let round = 1; round <= 3; round++) {
    const head = run.head;
    const inspected = next(
      graph,
      run,
      outcome("review", "reviewed", { head, issues: ["R" + round] }),
    );
    const fixing = next(graph, inspected, outcome("score", "fix", { head, issues: ["R" + round] }));
    run = next(graph, fixing, outcome("plan", "ready"));
    const written = next(
      graph,
      run,
      outcome("implement", "committed", { head: String(round).repeat(40) }),
    );
    run = written;
  }
  const head = run.head;
  const inspected = next(graph, run, outcome("review", "reviewed", { head, issues: ["R4"] }));
  const over = advance(graph, inspected, outcome("score", "fix", { head, issues: ["R4"] }));
  assert.equal(over.kind, "final");
  assert.ok(over.kind === "final");
  assert.equal(over.status, "stopped");
  assert.equal(over.reason, "reviewFixes limit reached");
});

test("the same issue cannot be corrected more often than the per-issue allowance", () => {
  const graph = graphOf();
  let run = runToReview(graph);
  for (let round = 1; round <= 2; round++) {
    const head = run.head;
    const inspected = next(graph, run, outcome("review", "reviewed", { head, issues: ["R1"] }));
    const fixing = next(graph, inspected, outcome("score", "fix", { head, issues: ["R1"] }));
    run = next(graph, fixing, outcome("plan", "ready"));
    run = next(graph, run, outcome("implement", "committed", { head: String(round).repeat(40) }));
  }
  const head = run.head;
  const inspected = next(graph, run, outcome("review", "reviewed", { head, issues: ["R1"] }));
  const over = advance(graph, inspected, outcome("score", "fix", { head, issues: ["R1"] }));
  assert.equal(over.kind, "final");
  assert.ok(over.kind === "final");
  assert.equal(over.reason, "issue limit");
});

test("the step budget and the run clock both stop a long run", () => {
  const graph = graphOf();
  const reviewed = runToReview(graph);
  const steps = advance(
    graph,
    { ...reviewed, visits: graph.revision.limits.maxSteps },
    outcome("review", "reviewed", { head: reviewed.head, issues: [] }),
  );
  assert.equal(steps.kind, "final");
  assert.ok(steps.kind === "final");
  assert.equal(steps.reason, "step limit");
  const clock = advance(
    graph,
    { ...reviewed, elapsed: graph.revision.limits.runMinutes },
    outcome("review", "reviewed", { head: reviewed.head, issues: [] }),
  );
  assert.equal(clock.kind, "final");
  assert.ok(clock.kind === "final");
  assert.equal(clock.reason, "run time limit");
});

test("an outcome the step cannot produce, or one from another step, is held", () => {
  const graph = graphOf();
  const reviewed = runToReview(graph);
  const unknown = advance(graph, reviewed, outcome("review", "pass"));
  assert.ok(unknown.kind === "hold");
  assert.equal(unknown.reason, "unknown outcome");
  const elsewhere = advance(graph, reviewed, outcome("test", "collected"));
  assert.ok(elsewhere.kind === "hold");
  assert.equal(elsewhere.reason, "outcome from another step");
});

test("a custom route with a repeated approval reaches completion", () => {
  const document = edit(starter(), (draft) => {
    const confirm = draft.nodes.find((node) => node.id === "confirm");
    assert.ok(confirm);
    const revise = confirm.edges.find((edge) => edge.outcome === "revise");
    assert.ok(revise);
    revise.repeat = "approval";
  });
  const frozen = freezeRevision(document, hash);
  assert.ok(frozen.ok);
  const graph = indexGraph(frozen.revision);
  const start = startRun(graph.revision.entry, base);
  const drafted = next(graph, start, outcome("interview", "draft", { draft: "d1" }));
  const revised = next(graph, drafted, outcome("confirm", "revise", { draft: "d1" }));
  assert.equal(revised.node, "interview");
  assert.equal(revised.counters.approval, 1);
  const again = next(graph, revised, outcome("interview", "draft", { draft: "d2" }));
  const approved = next(graph, again, outcome("confirm", "approve", { draft: "d2" }));
  assert.equal(approved.node, "plan");
});
