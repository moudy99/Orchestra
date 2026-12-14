import assert from "node:assert/strict";
import test from "node:test";
import { compileWorkflow } from "../src/application/compile-workflow.ts";
import { createWorkflow, publishRevision, type LibraryResult } from "../src/application/library.ts";
import { previewAssignments } from "../src/application/preview-assignment.ts";
import type { Node, WorkflowDocument } from "../src/domain/revision.ts";
import {
  locate,
  openEditor,
  reduce,
  type Action,
  type EditorState,
} from "../src/presentation/designer/reducer.ts";
import { edit, hash, libraryStore, node, starter } from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };

function withoutScoring(): WorkflowDocument {
  return edit(starter(), (d) => {
    d.nodes = d.nodes.filter((n) => n.id !== "score");
    delete d.layout.score;
    node(d, "review").edges[0].to = "test";
    const test = node(d, "test");
    test.assignments = test.assignments.filter((a) => a.role !== "ux");
  });
}

const scoring: Node = {
  id: "score",
  label: "Score review",
  kind: "score-review",
  assignments: [
    { id: "score-staff", role: "staff", inputs: [{ from: "review", report: "review" }] },
  ],
  edges: [],
};
const tester = {
  id: "test-ux",
  role: "ux",
  inputs: [{ from: "implement", report: "implementation" }],
};

const listView: Action[] = [
  { type: "add-step", node: scoring, at: { x: 0, y: 600 } },
  { type: "connect", from: "score", outcome: "fix", to: "plan", repeat: "reviewFixes" },
  { type: "connect", from: "score", outcome: "pass", to: "test" },
  { type: "connect", from: "review", outcome: "reviewed", to: "score" },
  { type: "add-assignment", node: "test", assignment: tester },
  { type: "select", id: "test" },
];
const canvasView: Action[] = [
  { type: "add-assignment", node: "test", assignment: tester },
  { type: "add-step", node: scoring, at: { x: 420, y: 180 } },
  { type: "move", node: "test", at: { x: 640, y: 180 } },
  { type: "connect", from: "review", outcome: "reviewed", to: "score" },
  { type: "connect", from: "score", outcome: "pass", to: "test" },
  { type: "connect", from: "score", outcome: "fix", to: "plan", repeat: "reviewFixes" },
];

function run(document: WorkflowDocument, actions: readonly Action[]) {
  return actions.reduce(reduce, openEditor(document));
}

function compiled(document: WorkflowDocument) {
  const result = compileWorkflow(document, hash);
  assert.ok(result.ok, JSON.stringify(!result.ok && result.diagnostics));
  return result;
}

function highlighted(state: EditorState) {
  const { diagnostics } = previewAssignments(state.document, hash);
  return diagnostics.map((d) => [d.code, locate(state.document, d)]);
}

test("US7: list and canvas edits compile to the same route and keep focus on the edited step", () => {
  const list = run(withoutScoring(), listView);
  const canvas = run(withoutScoring(), canvasView);
  assert.equal(list.selected, "test");
  assert.equal(canvas.selected, "score");
  const a = compiled(list.document);
  const b = compiled(canvas.document);
  assert.equal(a.revision.executionDigest, b.revision.executionDigest);
  assert.deepEqual(a.graph.conditions, b.graph.conditions);
  assert.deepEqual(a.graph.joins.test, ["test-functional", "test-regression", "test-ux"]);
  assert.deepEqual(a.graph.repeats.find((r) => r.from === "score")?.counter, "reviewFixes");
  assert.equal(a.revision.executionDigest, compiled(starter()).revision.executionDigest);
  assert.notDeepEqual(list.document.layout, canvas.document.layout);
});

for (const round of [1, 2]) {
  test(
    "US8 round " + round + ": a broken route is highlighted, blocks publishing and undoes exactly",
    async () => {
      const library = libraryStore();
      const created = (await createWorkflow(library.deps, ctx, "Mine", starter())) as LibraryResult;
      assert.ok(created.ok);
      const { workflowId } = created.entry;
      const before = library.snapshot(ctx.projectId);
      const start = reduce(openEditor(starter()), { type: "select", id: "review" });

      const cut = reduce(start, { type: "disconnect", from: "score", outcome: "pass" });
      assert.equal(cut.selected, "score");
      assert.deepEqual(highlighted(cut), [["missing-route", { node: "score", outcome: "pass" }]]);
      const loop = reduce(start, { type: "connect", from: "validate", outcome: "fix", to: "plan" });
      assert.deepEqual(highlighted(loop), [
        ["uncounted-return", { node: "validate", outcome: "fix" }],
      ]);

      for (const broken of [cut, loop]) {
        const result = await publishRevision(library.deps, ctx, {
          workflowId,
          expectedParent: 1,
          document: broken.document,
        });
        assert.equal(result.ok ? "published" : result.reason, "invalid");
        const undone = reduce(broken, { type: "undo" });
        assert.deepEqual([undone.document, undone.selected], [start.document, "review"]);
        assert.ok(previewAssignments(undone.document, hash).publishable);
      }
      assert.equal(library.snapshot(ctx.projectId), before);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US9 " + round + ": removing a decision restores identity, edges and focus on undo", () => {
    const original = starter();
    const selected = reduce(openEditor(original), { type: "select", id: "score" });
    const removed = reduce(selected, { type: "remove-step", node: "score" });
    assert.equal(
      removed.document.nodes.some((n) => n.id === "score"),
      false,
    );
    assert.equal(removed.document.nodes.find((n) => n.id === "review")?.edges.length, 0);
    const undone = reduce(removed, { type: "undo" });
    assert.deepEqual([undone.document, undone.selected], [original, "score"]);
    assert.equal(
      compiled(undone.document).revision.executionDigest,
      compiled(original).revision.executionDigest,
    );
    const redone = reduce(undone, { type: "redo" });
    assert.deepEqual(redone.document, removed.document);
    assert.equal(previewAssignments(redone.document, hash).publishable, false);
    assert.deepEqual(reduce(redone, { type: "redo" }).document, redone.document);
  });
}

test("SC-010: replayed route edits reopen identically and refused edits change nothing", () => {
  assert.deepEqual(run(withoutScoring(), listView), run(withoutScoring(), listView));
  const start = openEditor(starter());
  for (const action of [
    { type: "add-step", node: { ...scoring, id: "review" }, at: { x: 0, y: 0 } },
    { type: "add-assignment", node: "test", assignment: { ...tester, id: "test-functional" } },
    { type: "disconnect", from: "score", outcome: "missing" },
    { type: "move", node: "missing", at: { x: 0, y: 0 } },
  ] as const) {
    const refused = reduce(start, action);
    assert.ok(refused.error);
    assert.deepEqual([refused.document, refused.past], [start.document, []]);
  }
});

test("Review: each missing route is located at its own outcome", () => {
  const cut = run(starter(), [
    { type: "disconnect", from: "score", outcome: "pass" },
    { type: "disconnect", from: "score", outcome: "fix" },
  ]);
  assert.deepEqual(highlighted(cut), [
    ["missing-route", { node: "score", outcome: "fix" }],
    ["missing-route", { node: "score", outcome: "pass" }],
  ]);
});
