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
import { normalizeName, refuseLifecycle } from "../src/domain/library.ts";
import { edit, libraryStore, node, nodeIndex, starter } from "./support/workflows.ts";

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
      assert.deepEqual(stale?.current, {
        revision: 2,
        changes: ["/layout", "/nodes/" + nodeIndex(windowB, "validate")],
      });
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

test("review: the stored revision is the compiled snapshot, not the caller's later edits", async () => {
  const { deps, library, workflowId } = await libraryWithCopy();
  const loaded = await readRevision(deps, ctx, workflowId, 1);
  assert.ok(loaded);
  const draft = edit(loaded.document, (d) => (d.layout.plan = { x: 5, y: 5 })) as ReturnType<
    typeof starter
  >;
  const expected = structuredClone(draft);
  library.interleave(async () => {
    delete node(draft, "score").edges.find((e) => e.outcome === "fix")!.repeat;
    node(draft, "validate").assignments[0].model = { primary: "missing", fallbacks: [] };
  });
  ok(await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document: draft }));
  const stored = await readRevision(deps, ctx, workflowId, 2);
  assert.deepEqual(stored?.document, expected);
  assert.equal(stored?.executionDigest, loaded.executionDigest);
});

test("review: an archived workflow still replays a publish that already succeeded", async () => {
  const { deps, workflowId } = await libraryWithCopy();
  const loaded = await readRevision(deps, ctx, workflowId, 1);
  assert.ok(loaded);
  const document = edit(loaded.document, (d) => (d.layout.plan = { x: 7, y: 7 }));
  ok(await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document }));
  ok(await archiveWorkflow(deps, ctx, workflowId));
  const replay = ok(await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document }));
  assert.deepEqual([replay.revision, replay.replayed], [2, true]);
});

test("review: names fold capital sharp s like SS and IDs cannot collide", async () => {
  const { deps, workflowId } = await libraryWithCopy("STRA\u1E9EE");
  ok(await archiveWorkflow(deps, ctx, workflowId));
  const newer = ok(await createWorkflow(deps, ctx, "Strasse", starter()));
  const blocked = refusal(await restoreWorkflow(deps, ctx, workflowId));
  assert.deepEqual(
    [blocked?.reason, blocked?.conflictWith],
    ["name-taken", newer.entry.workflowId],
  );

  const library = libraryStore();
  const fixed = { ...library.deps, newWorkflowId: () => starterId };
  await assert.rejects(createWorkflow(fixed, ctx, "Private", starter()));
  ok(await installStarter(fixed, ctx, "Full Team", starter()));
  const repeated = { ...library.deps, newWorkflowId: () => "wf-same" };
  ok(await createWorkflow(repeated, ctx, "One", starter()));
  await assert.rejects(createWorkflow(repeated, ctx, "Two", starter()));
});

test("review: a caller changing its context or draft mid-write cannot redirect the write", async () => {
  const { deps, library, workflowId } = await libraryWithCopy();
  const loaded = await readRevision(deps, ctx, workflowId, 1);
  assert.ok(loaded);
  const mine = { ...ctx };
  const draft = {
    workflowId,
    expectedParent: 1,
    document: edit(loaded.document, (d) => (d.layout.plan = { x: 3, y: 3 })),
  };
  const store = {
    ...deps.store,
    read: async (projectId: string) => {
      const index = await deps.store.read(projectId);
      mine.projectId = "Q";
      draft.expectedParent = 7;
      return index;
    },
  };
  ok(await publishRevision({ ...deps, store }, mine, draft));
  assert.equal((await readRevision(deps, ctx, workflowId, 2))?.parent, 1);
  assert.equal(library.version("Q"), 0);
});

test("review: a stale conflict names changed elements by position, never by caller text", async () => {
  const { deps, workflowId } = await libraryWithCopy();
  const loaded = await readRevision(deps, ctx, workflowId, 1);
  assert.ok(loaded);
  ok(
    await publishRevision(deps, ctx, {
      workflowId,
      expectedParent: 1,
      document: edit(loaded.document, (d) => (d.layout.plan = { x: 9, y: 9 })),
    }),
  );
  const marker = "sk-test-secret-0003";
  const draft = edit(loaded.document, (d) => (d.layout[marker] = { x: 0, y: 0 }));
  const stale = refusal(
    await publishRevision(deps, ctx, { workflowId, expectedParent: 1, document: draft }),
  );
  assert.deepEqual(stale?.current?.changes, ["/layout"]);
  assert.ok(!JSON.stringify(stale).includes(marker));
});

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

test("only binding the starter's models passes the starter protection, never an archived entry", () => {
  const entry = {
    workflowId: "full-team",
    name: "Full Team",
    normalizedName: "full team",
    currentRevision: 1,
    archived: false,
    builtIn: true,
    updatedAt: "2026-12-15T00:00:00.000Z",
  };
  assert.equal(refuseLifecycle(entry, "publish"), "starter-protected");
  assert.equal(refuseLifecycle(entry, "bind-starter-models"), undefined);
  assert.equal(refuseLifecycle({ ...entry, archived: true }, "bind-starter-models"), "archived");
});
