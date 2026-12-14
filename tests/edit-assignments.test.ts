import assert from "node:assert/strict";
import test from "node:test";
import {
  createWorkflow,
  publishRevision,
  readRevision,
  type LibraryResult,
} from "../src/application/library.ts";
import { previewAssignments } from "../src/application/preview-assignment.ts";
import { locate, openEditor, reduce, type Action } from "../src/presentation/designer/reducer.ts";
import type { WorkflowDocument } from "../src/domain/revision.ts";
import { edit, hash, libraryStore, starter } from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };

function bound(): WorkflowDocument {
  return edit(starter(), (d) => {
    d.modelSlots.reasoning = { provider: "a", model: "large" };
    d.modelSlots.alternate = { provider: "b", model: "medium" };
    d.modelSlots.coding = { provider: "c", model: "code" };
    d.modelSlots.testing = { provider: "d", model: "test" };
  });
}

function apply(document: WorkflowDocument, actions: readonly Action[]) {
  return actions.reduce(reduce, openEditor(document));
}

function staffOf(document: WorkflowDocument) {
  return document.roles.find((role) => role.id === "staff")!;
}

function previewOf(document: WorkflowDocument, assignment: string) {
  return previewAssignments(document, hash).assignments.find((a) => a.assignment === assignment)!;
}

test("US4: only the validation step changes model while scoring stays inherited", () => {
  const document = bound();
  const state = apply(document, [
    { type: "add-alternate", assignment: "validate-staff", slot: "coding" },
    { type: "move-alternate", assignment: "validate-staff", from: 1, to: 0 },
    { type: "set-prompt", role: "staff", text: "Decide each issue with evidence." },
    { type: "select", id: "validate" },
  ]);
  assert.equal(state.error, undefined);
  assert.equal(state.selected, "validate");
  assert.deepEqual(staffOf(state.document).model, staffOf(document).model);
  const score = previewOf(state.document, "score-staff");
  const validate = previewOf(state.document, "validate-staff");
  assert.deepEqual([score.inherited, score.model], [true, staffOf(document).model]);
  assert.deepEqual(
    [validate.inherited, validate.model],
    [false, { primary: "reasoning", fallbacks: ["coding", "alternate"] }],
  );
  assert.deepEqual(validate.candidates, [
    { provider: "a", model: "large" },
    { provider: "c", model: "code" },
    { provider: "b", model: "medium" },
  ]);
  assert.ok(score.instructions.startsWith("Decide each issue with evidence.\n\n"));
  assert.equal(score.instructions, validate.instructions);
  assert.ok(previewAssignments(state.document, hash).publishable);
});

for (const round of [1, 2]) {
  test(
    "US5 round " + round + ": a skill above the role ceiling or a repeated alternate is refused",
    async () => {
      const library = libraryStore();
      const created = (await createWorkflow(library.deps, ctx, "Mine", bound())) as LibraryResult;
      assert.ok(created.ok);
      const { workflowId } = created.entry;
      const original = await readRevision(library.deps, ctx, workflowId, 1);
      assert.ok(original);
      const before = library.snapshot(ctx.projectId);

      const staff = original.document.roles.findIndex((role) => role.id === "staff");
      const skill = staffOf(original.document).skills[0];
      const risky = edit(original.document, (d) => {
        d.assets.find((asset) => asset.id === skill)!.requires = "edit-and-commit";
      });
      const preview = previewAssignments(risky, hash);
      assert.equal(preview.publishable, false);
      assert.deepEqual(
        preview.diagnostics.map((d) => [d.code, d.path]),
        [["skill-exceeds-role", "/roles/" + staff + "/skills/0"]],
      );
      assert.deepEqual(locate(risky, preview.diagnostics[0].path), { role: "staff" });
      const refused = await publishRevision(library.deps, ctx, {
        workflowId,
        expectedParent: 1,
        document: risky,
      });
      assert.equal(refused.ok ? "published" : refused.reason, "invalid");
      assert.equal(library.snapshot(ctx.projectId), before);

      const repeated = reduce(openEditor(original.document), {
        type: "add-alternate",
        assignment: "validate-staff",
        slot: "reasoning",
      });
      assert.deepEqual(
        [repeated.error, repeated.document],
        ["duplicate-alternate", original.document],
      );
      const sameBinding = edit(
        original.document,
        (d) => (d.modelSlots.coding = { provider: "a", model: "large" }),
      );
      const doubled = apply(sameBinding, [
        {
          type: "override",
          assignment: "validate-staff",
          model: { primary: "reasoning", fallbacks: ["coding"] },
        },
      ]);
      const validate = original.document.nodes.findIndex((n) => n.id === "validate");
      assert.deepEqual(
        previewAssignments(doubled.document, hash).diagnostics.map((d) => [d.code, d.path]),
        [["duplicate-binding", "/nodes/" + validate + "/assignments/0/model/fallbacks/0"]],
      );

      const fixed = apply(risky, [
        { type: "set-permission", role: "staff", permission: "edit-and-commit" },
      ]);
      assert.equal(fixed.error, undefined);
      assert.deepEqual(
        previewAssignments(fixed.document, hash).diagnostics.map((d) => d.code),
        ["invalid-permission", "invalid-permission"],
      );
      const repaired = apply(fixed.document, [
        { type: "set-skills", role: "staff", skills: staffOf(risky).skills.slice(1) },
      ]);
      const back = apply(repaired.document, [
        { type: "set-permission", role: "staff", permission: "read-only" },
      ]);
      assert.ok(previewAssignments(back.document, hash).publishable);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US6 " + round + ": resetting one step override restores only that step", () => {
    const document = bound();
    const state = apply(document, [
      {
        type: "override",
        assignment: "score-staff",
        model: { primary: "reasoning", fallbacks: ["alternate", "coding"] },
      },
      {
        type: "override",
        assignment: "validate-staff",
        model: { primary: "reasoning", fallbacks: ["coding", "testing"] },
      },
      { type: "move-alternate", assignment: "validate-staff", from: 0, to: 1 },
      { type: "reset-override", assignment: "score-staff" },
    ]);
    assert.equal(state.selected, "score");
    const score = previewOf(state.document, "score-staff");
    const validate = previewOf(state.document, "validate-staff");
    assert.deepEqual([score.inherited, score.model], [true, staffOf(document).model]);
    assert.deepEqual(validate.model, { primary: "reasoning", fallbacks: ["testing", "coding"] });
    assert.deepEqual(staffOf(state.document), staffOf(document));
    const invalid = reduce(state, {
      type: "move-alternate",
      assignment: "validate-staff",
      from: 0,
      to: 5,
    });
    assert.deepEqual([invalid.error, invalid.document], ["invalid-move", state.document]);
    const duplicate = reduce(state, {
      type: "add-alternate",
      assignment: "validate-staff",
      slot: "testing",
    });
    assert.equal(duplicate.error, "duplicate-alternate");
  });
}

test("SC-010: the same edits reopen to the same preview without provider calls", () => {
  const actions: Action[] = [
    { type: "add-alternate", assignment: "validate-staff", slot: "coding" },
    { type: "rename-role", role: "staff", name: "Quality lead" },
  ];
  const first = apply(bound(), actions);
  const second = apply(bound(), actions);
  assert.deepEqual(first, second);
  assert.deepEqual(
    previewAssignments(first.document, hash),
    previewAssignments(second.document, hash),
  );
  assert.equal(
    apply(bound(), [{ type: "reset-override", assignment: "missing" }]).error,
    "unknown-element",
  );
});
