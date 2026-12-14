import assert from "node:assert/strict";
import test from "node:test";
import {
  createWorkflow,
  publishRevision,
  readRevision,
  type LibraryResult,
} from "../src/application/library.ts";
import {
  copyDraft,
  discardDraft,
  reapplyDraft,
  recordEdit,
  restoreDraft,
  saveDraft,
  type DraftResult,
  type RecoverDeps,
} from "../src/application/recover-draft.ts";
import type { WorkflowDocument } from "../src/domain/revision.ts";
import { draftStore, heldPublish, tick } from "./support/drafts.ts";
import { edit, libraryStore, starter } from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };

function version(n: number): WorkflowDocument {
  return edit(starter(), (d) => (d.nodes[1].label = "Plan v" + n));
}

function ok(result: LibraryResult) {
  assert.ok(result.ok, JSON.stringify(result));
  return result;
}

function viewOf(result: DraftResult) {
  assert.ok(result.ok, JSON.stringify(result));
  return result.view;
}

async function fixture(held = true) {
  const library = libraryStore();
  const created = ok(await createWorkflow(library.deps, ctx, "Mine", starter()));
  const drafts = draftStore();
  let drafted = 0;
  const publisher = heldPublish(library.deps);
  const deps: RecoverDeps = {
    drafts: drafts.store,
    publish: held ? publisher.publish : (c, d) => publishRevision(library.deps, c, d),
    copy: (c, name, document) => createWorkflow(library.deps, c, name, document),
    newDraftId: () => "draft-" + ++drafted,
  };
  return { library, drafts, publisher, deps, workflowId: created.entry.workflowId };
}

async function at(deps: RecoverDeps, workflowId: string) {
  const current = await restoreDraft(deps, ctx, workflowId);
  return { draftId: current?.draft.draftId, generation: current?.draft.generation ?? 0 };
}

async function editTo(deps: RecoverDeps, workflowId: string, from: number, to: number) {
  for (let g = from; g < to; g++)
    viewOf(
      await recordEdit(deps, ctx, workflowId, {
        expected: await at(deps, workflowId),
        parentRevision: 1,
        document: version(g + 1),
        selectedId: "step-" + (g + 1),
      }),
    );
}

test("US1: an edit made during an earlier save stays dirty and can be restored or discarded", async () => {
  const { library, publisher, deps, workflowId } = await fixture();
  await editTo(deps, workflowId, 0, 7);
  const saving = saveDraft(deps, ctx, workflowId, await at(deps, workflowId));
  await tick();
  assert.equal(publisher.calls.length, 1);
  await editTo(deps, workflowId, 7, 8);
  await publisher.deliver(0);
  const settled = viewOf(await saving);
  assert.deepEqual(
    [settled.dirty, settled.draft.generation, settled.draft.savedGeneration],
    [true, 8, 7],
  );
  assert.deepEqual([settled.draft.parentRevision, settled.draft.pending], [2, undefined]);
  assert.deepEqual((await readRevision(library.deps, ctx, workflowId, 2))?.document, version(7));

  const reloaded = await restoreDraft(deps, ctx, workflowId);
  assert.deepEqual(
    [reloaded?.dirty, reloaded?.draft.document, reloaded?.draft.selectedId],
    [true, version(8), "step-8"],
  );
  await discardDraft(deps, ctx, workflowId, await at(deps, workflowId));
  assert.equal(await restoreDraft(deps, ctx, workflowId), undefined);
  assert.equal(await readRevision(library.deps, ctx, workflowId, 3), undefined);
  assert.deepEqual((await readRevision(library.deps, ctx, workflowId, 2))?.document, version(7));
});

async function conflicted() {
  const f = await fixture(false);
  await editTo(f.deps, f.workflowId, 0, 1);
  const other = edit(starter(), (d) => (d.nodes[2].label = "Other window"));
  ok(
    await publishRevision(f.library.deps, ctx, {
      workflowId: f.workflowId,
      expectedParent: 1,
      document: other,
    }),
  );
  const back = await restoreDraft(f.deps, ctx, f.workflowId);
  assert.deepEqual([back?.dirty, back?.draft.document], [true, version(1)]);
  const before = f.library.snapshot(ctx.projectId);
  const refused = viewOf(
    await saveDraft(f.deps, ctx, f.workflowId, await at(f.deps, f.workflowId)),
  );
  assert.equal(f.library.snapshot(ctx.projectId), before);
  assert.deepEqual(
    [refused.dirty, refused.draft.conflict?.revision, refused.draft.document],
    [true, 2, version(1)],
  );
  assert.ok(refused.draft.conflict?.changes.length);
  return { ...f, other };
}

for (const round of [1, 2]) {
  test(
    "US2 round " + round + ": a stale parent keeps both versions and offers both repairs",
    async () => {
      const reapplied = await conflicted();
      const ready = viewOf(
        await reapplyDraft(
          reapplied.deps,
          ctx,
          reapplied.workflowId,
          await at(reapplied.deps, reapplied.workflowId),
        ),
      );
      assert.deepEqual([ready.draft.parentRevision, ready.draft.conflict], [2, undefined]);
      const saved = viewOf(
        await saveDraft(
          reapplied.deps,
          ctx,
          reapplied.workflowId,
          await at(reapplied.deps, reapplied.workflowId),
        ),
      );
      assert.deepEqual([saved.dirty, saved.draft.parentRevision], [false, 3]);
      const library = reapplied.library.deps;
      const id = reapplied.workflowId;
      assert.deepEqual((await readRevision(library, ctx, id, 2))?.document, reapplied.other);
      assert.deepEqual((await readRevision(library, ctx, id, 3))?.document, version(1));

      const copied = await conflicted();
      const copy = await copyDraft(
        copied.deps,
        ctx,
        copied.workflowId,
        await at(copied.deps, copied.workflowId),
        "Mine (my version)",
      );
      assert.ok(copy.ok);
      assert.deepEqual(
        (await readRevision(copied.library.deps, ctx, copy.entry.workflowId, 1))?.document,
        version(1),
      );
      assert.deepEqual(
        (await readRevision(copied.library.deps, ctx, copied.workflowId, 2))?.document,
        copied.other,
      );
      assert.equal(await restoreDraft(copied.deps, ctx, copied.workflowId), undefined);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test(
    "US3 " + round + ": an older failure after a newer success leaves the draft clean",
    async () => {
      const { publisher, deps, workflowId } = await fixture();
      await editTo(deps, workflowId, 0, 7);
      const seventh = saveDraft(deps, ctx, workflowId, await at(deps, workflowId));
      await tick();
      await editTo(deps, workflowId, 7, 8);
      const eighth = saveDraft(deps, ctx, workflowId, await at(deps, workflowId));
      await tick();
      assert.equal(publisher.calls.length, 2);
      await publisher.deliver(1);
      assert.deepEqual(viewOf(await eighth).dirty, false);
      await publisher.deliver(0, { ok: false, reason: "contention" });
      const late = viewOf(await seventh);
      const second = await restoreDraft(deps, ctx, workflowId);
      for (const reopened of [late, second]) {
        assert.deepEqual(
          [
            reopened?.dirty,
            reopened?.draft.parentRevision,
            reopened?.draft.pending,
            reopened?.draft.failure,
            reopened?.draft.selectedId,
          ],
          [false, 2, undefined, undefined, "step-8"],
        );
      }
    },
  );
}

test("SC-010: drafts reopen unchanged, stay with their author and refuse a stale window", async () => {
  const f = await conflicted();
  const original = await restoreDraft(f.deps, ctx, f.workflowId);
  ok(await createWorkflow(f.library.deps, ctx, "Unrelated", starter()));
  assert.deepEqual(await restoreDraft(f.deps, ctx, f.workflowId), original);
  for (const other of [
    { projectId: "Q", actorId: "U" },
    { projectId: "P", actorId: "V" },
  ])
    assert.equal(await restoreDraft(f.deps, other, f.workflowId), undefined);
  const before = f.drafts.snapshot();
  const stale = await recordEdit(f.deps, ctx, f.workflowId, {
    expected: { generation: 0 },
    parentRevision: 1,
    document: version(9),
    selectedId: null,
  });
  assert.deepEqual(stale, { ok: false, reason: "stale-generation" });
  assert.equal(f.drafts.snapshot(), before);
  assert.ok(!JSON.stringify(original).includes("Unrelated"));
});

test("Review: a late save never settles a draft discarded and recreated meanwhile", async () => {
  const { publisher, deps, workflowId } = await fixture();
  await editTo(deps, workflowId, 0, 1);
  const saving = saveDraft(deps, ctx, workflowId, await at(deps, workflowId));
  await tick();
  assert.ok((await discardDraft(deps, ctx, workflowId, await at(deps, workflowId))).ok);
  viewOf(
    await recordEdit(deps, ctx, workflowId, {
      expected: { generation: 0 },
      parentRevision: 1,
      document: version(5),
      selectedId: null,
    }),
  );
  await publisher.deliver(0);
  await saving;
  const replacement = await restoreDraft(deps, ctx, workflowId);
  assert.deepEqual(
    [replacement?.dirty, replacement?.draft.parentRevision, replacement?.draft.document],
    [true, 1, version(5)],
  );
});

test("Review: a stale window cannot discard or publish newer edits", async () => {
  const { publisher, drafts, deps, workflowId } = await fixture();
  await editTo(deps, workflowId, 0, 1);
  const seen = await at(deps, workflowId);
  await editTo(deps, workflowId, 1, 2);
  const before = drafts.snapshot();
  assert.deepEqual(await discardDraft(deps, ctx, workflowId, seen), {
    ok: false,
    reason: "stale-generation",
  });
  assert.deepEqual(await saveDraft(deps, ctx, workflowId, seen), {
    ok: false,
    reason: "stale-generation",
  });
  assert.equal(publisher.calls.length, 0);
  assert.equal(drafts.snapshot(), before);
});

test("Review: overlapping saves settled oldest first leave no pending save", async () => {
  const { publisher, deps, workflowId } = await fixture();
  await editTo(deps, workflowId, 0, 7);
  const seventh = saveDraft(deps, ctx, workflowId, await at(deps, workflowId));
  await tick();
  await editTo(deps, workflowId, 7, 8);
  const eighth = saveDraft(deps, ctx, workflowId, await at(deps, workflowId));
  await tick();
  await publisher.deliver(0);
  await publisher.deliver(1);
  await Promise.all([seventh, eighth]);
  const settled = await restoreDraft(deps, ctx, workflowId);
  assert.deepEqual(
    [
      settled?.dirty,
      settled?.draft.pending,
      settled?.draft.parentRevision,
      settled?.draft.conflict,
    ],
    [true, undefined, 2, undefined],
  );
});
