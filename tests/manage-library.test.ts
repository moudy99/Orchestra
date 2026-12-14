import assert from "node:assert/strict";
import test from "node:test";
import {
  archiveWorkflow,
  createWorkflow,
  duplicateWorkflow,
  installStarter,
  listWorkflows,
  publishRevision,
  readRevision,
  renameWorkflow,
  restoreWorkflow,
  starterId,
  type LibraryResult,
} from "../src/application/library.ts";
import { normalizeName } from "../src/domain/library.ts";
import { edit, libraryStore, node, starter } from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };

function ok(result: LibraryResult) {
  assert.ok(result.ok, JSON.stringify(result));
  return result;
}

function refusal(result: LibraryResult) {
  assert.equal(result.ok, false);
  return result.ok ? undefined : result;
}

async function libraryWithCopy(name = "My team") {
  const library = libraryStore();
  ok(await installStarter(library.deps, ctx, "Full Team", starter()));
  const copy = ok(await duplicateWorkflow(library.deps, ctx, starterId, name));
  return { library, deps: library.deps, workflowId: copy.entry.workflowId };
}

function pinnedRun(revision: Awaited<ReturnType<typeof readRevision>>) {
  assert.ok(revision);
  return { workflowId: revision.workflowId, revision: revision.revision, name: revision.name };
}

test("US7: rename, archive and restore keep one identity and old runs keep their names", async () => {
  const { library, deps, workflowId } = await libraryWithCopy();
  const run = pinnedRun(await readRevision(deps, ctx, workflowId, 1));
  ok(await renameWorkflow(deps, ctx, workflowId, "Renamed team"));
  ok(await archiveWorkflow(deps, ctx, workflowId));
  assert.deepEqual(
    (await listWorkflows(deps, ctx)).map((e) => e.workflowId),
    [starterId],
  );
  assert.deepEqual(
    (await listWorkflows(deps, ctx, "renamed", true)).map((e) => e.workflowId),
    [workflowId],
  );
  ok(await restoreWorkflow(deps, ctx, workflowId));
  const picker = await listWorkflows(deps, ctx, "renamed");
  assert.deepEqual(
    picker.map((e) => [e.workflowId, e.name, e.currentRevision, e.archived]),
    [[workflowId, "Renamed team", 1, false]],
  );
  assert.deepEqual(await listWorkflows(deps, ctx, "", true), []);
  assert.deepEqual(pinnedRun(await readRevision(deps, ctx, run.workflowId, run.revision)), {
    workflowId,
    revision: 1,
    name: "My team",
  });
  const version = library.version(ctx.projectId);
  assert.equal(refusal(await archiveWorkflow(deps, ctx, starterId))?.reason, "starter-protected");
  assert.equal(
    refusal(await renameWorkflow(deps, ctx, starterId, "Mine"))?.reason,
    "starter-protected",
  );
  const starterDraft = { workflowId: starterId, expectedParent: 1, document: starter() };
  assert.equal(
    refusal(await publishRevision(deps, ctx, starterDraft))?.reason,
    "starter-protected",
  );
  assert.equal(library.version(ctx.projectId), version);
});

for (const round of [1, 2]) {
  test(
    "US8 round " + round + ": a stale draft or trimmed name collision keeps the current revision",
    async () => {
      const { library, deps, workflowId } = await libraryWithCopy();
      const loaded = await readRevision(deps, ctx, workflowId, 1);
      assert.ok(loaded);
      const windowA = edit(loaded.document, (d) => (d.layout.plan = { x: 10, y: 10 }));
      const windowB = edit(loaded.document, (d) => {
        node(d, "validate").assignments[0].model = { primary: "alternate", fallbacks: [] };
      });
      ok(await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document: windowA }));
      const before = library.snapshot(ctx.projectId);
      const stale = refusal(
        await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document: windowB }),
      );
      assert.deepEqual(stale?.current, { revision: 2, changes: ["layout/plan", "nodes/validate"] });
      assert.equal(library.snapshot(ctx.projectId), before);
      assert.deepEqual((await readRevision(deps, ctx, workflowId, 2))?.document, windowA);

      const collision = refusal(await createWorkflow(deps, ctx, "  my TEAM ", windowB));
      assert.deepEqual([collision?.reason, collision?.conflictWith], ["name-taken", workflowId]);
      assert.equal(refusal(await createWorkflow(deps, ctx, " 　 ", windowB))?.reason, "blank-name");
      assert.equal(library.snapshot(ctx.projectId), before);
      const copy = ok(await createWorkflow(deps, ctx, "My team (validation model)", windowB));
      assert.notEqual(copy.entry.workflowId, workflowId);
      assert.equal((await readRevision(deps, ctx, workflowId, 2))?.revision, 2);
    },
  );
}

test("US8: a publish that loses a concurrent write is decided again on fresh state", async () => {
  const { deps, library, workflowId } = await libraryWithCopy();
  const loaded = await readRevision(deps, ctx, workflowId, 1);
  assert.ok(loaded);
  const first = edit(loaded.document, (d) => (d.layout.plan = { x: 1, y: 1 }));
  const second = edit(loaded.document, (d) => (d.layout.plan = { x: 2, y: 2 }));
  library.interleave(async () => {
    ok(await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document: first }));
  });
  const result = refusal(
    await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document: second }),
  );
  assert.equal(result?.reason, "stale-parent");
  assert.deepEqual((await readRevision(deps, ctx, workflowId, 2))?.document, first);
  assert.equal(await readRevision(deps, ctx, workflowId, 3), undefined);
});

for (const round of ["fresh", "repeat"]) {
  test(
    "US9 " + round + ": restore never replaces a newer workflow with the same name",
    async () => {
      const { library, deps, workflowId } = await libraryWithCopy("Alpha");
      const oldRun = pinnedRun(await readRevision(deps, ctx, workflowId, 1));
      ok(await archiveWorkflow(deps, ctx, workflowId));
      const newer = ok(await createWorkflow(deps, ctx, " alpha", starter()));
      const before = library.snapshot(ctx.projectId);
      const blocked = refusal(await restoreWorkflow(deps, ctx, workflowId));
      assert.deepEqual(
        [blocked?.reason, blocked?.conflictWith],
        ["name-taken", newer.entry.workflowId],
      );
      assert.equal(library.snapshot(ctx.projectId), before);
      ok(await restoreWorkflow(deps, ctx, workflowId, "Alpha (archived)"));
      const picker = await listWorkflows(deps, ctx, "alpha");
      assert.deepEqual(
        picker.map((e) => [e.workflowId, e.name]),
        [
          [newer.entry.workflowId, "alpha"],
          [workflowId, "Alpha (archived)"],
        ],
      );
      assert.equal((await readRevision(deps, ctx, newer.entry.workflowId, 1))?.name, "alpha");
      assert.deepEqual(pinnedRun(await readRevision(deps, ctx, workflowId, 1)), oldRun);
    },
  );
}

test("SC-010: library outcomes reopen identically and stay inside their project", async () => {
  const { deps, workflowId } = await libraryWithCopy();
  const renamed = ok(await renameWorkflow(deps, ctx, workflowId, "Second name"));
  const again = ok(await renameWorkflow(deps, ctx, workflowId, " Second name "));
  assert.deepEqual([again.entry, again.replayed], [renamed.entry, true]);
  const [reopened] = await listWorkflows(deps, ctx, "second");
  assert.deepEqual(reopened, renamed.entry);
  const other = { projectId: "Q", actorId: "U" };
  assert.deepEqual(await listWorkflows(deps, other), []);
  assert.equal(await readRevision(deps, other, workflowId, 1), undefined);
  assert.equal(refusal(await archiveWorkflow(deps, other, workflowId))?.reason, "not-found");
  assert.equal(normalizeName(" Ｓｔｒａßｅ "), normalizeName("STRASSE"));
});
