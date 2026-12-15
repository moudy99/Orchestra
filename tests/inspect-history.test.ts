import assert from "node:assert/strict";
import test from "node:test";
import { listHistory, openRun, type HistoryPage } from "../src/application/history.ts";
import {
  followParent,
  openReport,
  traceReport,
  type ReportView,
} from "../src/application/read-report.ts";
import {
  approvalSubject,
  compareRestart,
  confirmRestart,
  restartChoices,
  type RestartChoice,
} from "../src/application/restart.ts";
import { openHistory, reduceNav } from "../src/presentation/run/history-nav.ts";
import { openPane, reducePane, type ReportPane } from "../src/presentation/run/report-pane.ts";
import { historyFixture, summary } from "./support/history-fixtures.ts";
import { hostile, reportFixture } from "./support/report-fixtures.ts";
import { ctx, restartFixture } from "./support/restart-fixtures.ts";

const final = { runId: "R", artifactId: "final" };

function page(result: Awaited<ReturnType<typeof listHistory>>): HistoryPage {
  assert.ok(result.ok, JSON.stringify(result));
  return result.page;
}

test("US1: following the final report reaches the right evaluation with its role, revision, inputs and identity", async () => {
  const f = reportFixture();
  const report = await openReport(f.deps, ctx, final);
  assert.equal(report.availability, "verified");
  assert.deepEqual(report.parentIds, ["review", "test"]);
  const review = await followParent(f.deps, ctx, final, "review");
  assert.ok(review.availability === "verified");
  assert.deepEqual(
    [review.kind, review.visitId, review.producer.roleName, review.producer.revision],
    ["review", "R/5", "Staff reviewer", 2],
  );
  assert.deepEqual(
    [review.parentIds, review.producer.actualModel, review.digest.startsWith("sha256:")],
    [["plan"], { instanceId: "local-b", model: "medium" }, true],
  );
  const ux = await followParent(f.deps, ctx, final, "test");
  assert.ok(ux.availability === "verified");
  assert.deepEqual([ux.producer.roleName, ux.producer.actualModel], ["UX", "unknown"]);
  const trail = await traceReport(f.deps, ctx, final);
  assert.deepEqual(
    trail.map((v) => v.availability === "verified" && v.artifactId),
    ["final", "review", "test", "plan"],
  );
  assert.ok(report.availability === "verified" && report.text === hostile);
});

for (const round of [1, 2]) {
  test(
    "US2 round " + round + ": replaced, removed and unsafe evidence is distinguished and inert",
    async () => {
      const f = reportFixture();
      const ledger = f.ledger();
      assert.equal((await openReport(f.deps, ctx, final)).availability, "verified");
      f.replace("review", "# Review report\nRejected");
      f.remove("test");
      assert.deepEqual(await followParent(f.deps, ctx, final, "review"), {
        availability: "changed",
        artifactId: "review",
      });
      assert.deepEqual(await followParent(f.deps, ctx, final, "test"), {
        availability: "missing",
        artifactId: "test",
      });
      assert.deepEqual(await followParent(f.deps, ctx, final, "secret-q"), {
        availability: "denied",
        artifactId: "secret-q",
      });
      f.conflict("plan");
      assert.equal(
        (await openReport(f.deps, ctx, { runId: "R", artifactId: "plan" })).availability,
        "changed",
      );
      assert.deepEqual(await openReport(f.deps, ctx, { runId: "S", artifactId: "secret-q" }), {
        availability: "missing",
        artifactId: "secret-q",
      });
      assert.ok(!f.opened.includes("secret-q"));
      assert.equal(f.ledger(), ledger);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US3 " + round + ": revoking access after the first parent clears the pane", async () => {
    const f = reportFixture();
    let pane: ReportPane = openPane("P");
    const show = (view: ReportView, generation = pane.generation) =>
      (pane = reducePane(pane, { type: "opened", projectId: "P", generation, view }));
    const report = await openReport(f.deps, ctx, final);
    show(report);
    show(await followParent(f.deps, ctx, final, "review"));
    assert.equal(pane.trail.length, 2);
    f.revoke();
    const opened = f.opened.length;
    const next = await followParent(f.deps, ctx, final, "test");
    assert.deepEqual(next, { availability: "unavailable" });
    const before = pane.generation;
    show(next);
    assert.deepEqual(pane, {
      projectId: "P",
      generation: before + 1,
      trail: [],
      notice: "unavailable",
    });
    show(report, before);
    assert.equal(pane.trail.length, 0);
    assert.equal(f.opened.length, opened);
    assert.deepEqual(await traceReport(f.deps, ctx, final), [{ availability: "unavailable" }]);
    let switching = openPane("P");
    const pending = switching.generation;
    switching = reducePane(switching, { type: "project", projectId: "Q" });
    for (const projectId of ["P", "Q"])
      switching = reducePane(switching, {
        type: "opened",
        projectId,
        generation: pending,
        view: report,
      });
    assert.deepEqual(switching, { projectId: "Q", generation: 1, trail: [] });
  });
}

test("US4: tied runs stay reachable once with pinned names, and Back restores filters and position", async () => {
  const f = historyFixture();
  f.record(summary({ runId: "run-a", updatedAt: 5_000 }));
  f.record(summary({ runId: "run-b", updatedAt: 5_000 }));
  f.record(
    summary({ runId: "run-c", updatedAt: 6_000, teamName: "Other team", workflowId: "wf-2" }),
  );
  f.record(summary({ projectId: "Q", runId: "run-q", updatedAt: 9_000 }));
  const query = { workflowId: "wf-1", text: "checkout" };
  const first = page(await listHistory(f.deps, ctx, query, { limit: 1 }));
  assert.ok(first.nextCursor);
  const second = page(
    await listHistory(f.deps, ctx, query, { cursor: first.nextCursor, limit: 1 }),
  );
  assert.deepEqual(
    [...first.items, ...second.items].map((s) => [s.runId, s.teamName]),
    [
      ["run-a", "Checkout team"],
      ["run-b", "Checkout team"],
    ],
  );
  assert.equal(second.nextCursor, null);
  const opened = await openRun(f.deps, ctx, "run-b");
  assert.ok(opened.ok);
  assert.deepEqual(
    [opened.run.revision, opened.run.snapshot],
    [2, { pinned: "Checkout team", revision: 2 }],
  );
  let nav = reduceNav(openHistory("P"), { type: "filter", query });
  nav = reduceNav(nav, { type: "page", cursor: first.nextCursor });
  const list = nav.list;
  nav = reduceNav(nav, { type: "open", runId: "run-b" });
  assert.equal(nav.detail, "run-b");
  nav = reduceNav(nav, { type: "back" });
  assert.deepEqual(
    [nav.list.query, nav.list.cursors, nav.list.selectedRunId, nav.detail],
    [query, list.cursors, "run-b", undefined],
  );
});

for (const round of [1, 2]) {
  test(
    "US5 round " + round + ": revoked or foreign bookmarks show unavailable and no other project",
    async () => {
      const f = historyFixture();
      for (const runId of ["run-a", "run-b", "run-c"]) f.record(summary({ runId, updatedAt: 1 }));
      f.record(summary({ projectId: "Q", runId: "run-q" }));
      const first = page(await listHistory(f.deps, ctx, {}, { limit: 1 }));
      assert.ok(first.nextCursor);
      const asQ = await listHistory(
        f.deps,
        { projectId: "Q", actorId: "owner" },
        {},
        { cursor: first.nextCursor },
      );
      assert.deepEqual(asQ, { ok: false, reason: "invalid-cursor" });
      const otherFilter = await listHistory(
        f.deps,
        ctx,
        { status: "failed" },
        { cursor: first.nextCursor },
      );
      assert.deepEqual(otherFilter, { ok: false, reason: "invalid-cursor" });
      for (const forged of ["{", "null", JSON.stringify({ projectId: "P" })])
        assert.deepEqual(await listHistory(f.deps, ctx, {}, { cursor: forged }), {
          ok: false,
          reason: "invalid-cursor",
        });
      const before = f.state();
      f.revoke("P");
      assert.deepEqual(await listHistory(f.deps, ctx, {}, { cursor: first.nextCursor }), {
        ok: false,
        reason: "unavailable",
      });
      assert.deepEqual(await openRun(f.deps, ctx, "run-a"), { ok: false, reason: "unavailable" });
      assert.deepEqual(await openRun(f.deps, { projectId: "Q", actorId: "owner" }, "run-a"), {
        ok: false,
        reason: "not-found",
      });
      assert.equal(f.state(), before);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test(
    "US6 " + round + ": an update between tied pages keeps the listing fixed until refresh",
    async () => {
      const f = historyFixture();
      for (const runId of ["run-a", "run-b", "run-c", "run-d"])
        f.record(summary({ runId, updatedAt: 5_000 }));
      const first = page(await listHistory(f.deps, ctx, {}, { limit: 2 }));
      assert.ok(first.nextCursor);
      f.record(summary({ runId: "run-d", updatedAt: 7_000, status: "failed" }));
      f.record(summary({ runId: "run-e", updatedAt: 7_000 }));
      f.rebuild();
      const rest = page(await listHistory(f.deps, ctx, {}, { cursor: first.nextCursor, limit: 2 }));
      const ids = [...first.items, ...rest.items].map((s) => s.runId);
      assert.deepEqual(ids, ["run-a", "run-b", "run-c", "run-d"]);
      assert.equal(rest.items.at(-1)?.status, "completed");
      const refreshed = page(await listHistory(f.deps, ctx, {}, { limit: 10 }));
      assert.deepEqual(
        refreshed.items.map((s) => s.runId),
        ["run-d", "run-e", "run-a", "run-b", "run-c"],
      );
      assert.ok(refreshed.snapshotSequence > first.snapshotSequence);
    },
  );
}

async function newRunChoice(
  f: Awaited<ReturnType<typeof restartFixture>>,
  mode: "rerun-snapshot" | "start-latest",
  requestId: string,
): Promise<RestartChoice> {
  const compared = await compareRestart(f.deps, ctx, f.original.runId, mode);
  assert.ok(compared.ok, JSON.stringify(compared));
  const { comparison } = compared;
  return {
    sourceRunId: f.original.runId,
    mode,
    sourceRevision: comparison.sourceRevision,
    selectedRevision: comparison.selectedRevision,
    comparisonDigest: comparison.digest,
    newBase: "H4",
    requestId,
    consentRef: f.grant(approvalSubject(f.deps, ctx, comparison, "H4")),
  };
}

test("US7: rerun from snapshot starts one linked run on revision 2 with fresh consent", async () => {
  const f = await restartFixture();
  await f.publish((d) => void (d.limits.maxSteps = 90));
  await f.publish((d) => void (d.limits.maxSteps = 80));
  const original = JSON.stringify(f.original);
  f.setHead("H4");
  const choice = await newRunChoice(f, "rerun-snapshot", "K1");
  assert.deepEqual([choice.sourceRevision, choice.selectedRevision], [2, 2]);
  const [a, b] = await Promise.all([
    confirmRestart(f.deps, ctx, choice),
    confirmRestart(f.deps, ctx, choice),
  ]);
  assert.ok(a.ok && a.kind === "new-run" && b.ok && b.kind === "new-run");
  assert.equal(a.run.runId, b.run.runId);
  assert.notEqual(a.run.runId, f.original.runId);
  assert.deepEqual([a.run.revision, a.run.head, a.link.sourceRunId], [2, "H4", f.original.runId]);
  assert.equal(f.runs().length, 2);
  assert.equal(JSON.stringify(f.runs()[0]), original);
  assert.equal(f.links().length, 1);
});

for (const round of [1, 2]) {
  test(
    "US8 round " +
      round +
      ": revoked permissions and uncertain writes block only the affected options",
    async () => {
      const f = await restartFixture();
      await f.publish((d) => void (d.limits.maxSteps = 90));
      await f.publish((d) => {
        for (const role of d.roles)
          if (role.permission === "isolated-test") role.permission = "read-only";
      });
      f.setCapabilities(["read-only", "edit-and-commit"]);
      const choices = await restartChoices(f.deps, ctx, f.original.runId);
      assert.ok(choices.ok);
      assert.deepEqual(
        choices.options.map((o) => [o.mode, o.ok ? "ok" : o.reason]),
        [
          ["resume", "not-paused"],
          ["retry-assignment", "nothing-to-retry"],
          ["rerun-snapshot", "revoked-grant"],
          ["start-latest", "ok"],
        ],
      );
      const before = f.state();
      const reused: RestartChoice = {
        sourceRunId: f.original.runId,
        mode: "rerun-snapshot",
        sourceRevision: 2,
        selectedRevision: 2,
        comparisonDigest: "sha256:original",
        newBase: "H3",
        requestId: "K2",
        consentRef: "consent-original",
      };
      assert.deepEqual(await confirmRestart(f.deps, ctx, reused), {
        ok: false,
        reason: "revoked-grant",
      });
      f.setCapabilities(["read-only", "isolated-test", "edit-and-commit"]);
      f.setSource({ status: "failed", failed: ["test-ux"], uncertain: ["implement/a1"] });
      const blocked = await restartChoices(f.deps, ctx, f.original.runId);
      assert.ok(blocked.ok);
      assert.deepEqual(
        blocked.options.map((o) => (o.ok ? "ok" : o.reason)),
        ["not-paused", "uncertain-write", "uncertain-write", "uncertain-write"],
      );
      for (const mode of ["retry-assignment", "rerun-snapshot"] as const)
        assert.deepEqual(
          await confirmRestart(f.deps, ctx, { ...reused, mode, assignmentId: "test-ux" }),
          {
            ok: false,
            reason: "uncertain-write",
          },
        );
      f.setSource({ uncertain: [] });
      const compared = await compareRestart(f.deps, ctx, f.original.runId, "rerun-snapshot");
      assert.ok(compared.ok);
      assert.deepEqual(await confirmRestart(f.deps, ctx, reused), {
        ok: false,
        reason: "comparison-changed",
        comparison: compared.comparison,
      });
      assert.deepEqual(
        await confirmRestart(f.deps, ctx, {
          ...reused,
          comparisonDigest: compared.comparison.digest,
        }),
        { ok: false, reason: "consent-required" },
      );
      assert.deepEqual(
        await confirmRestart(f.deps, ctx, {
          ...reused,
          mode: "retry-assignment",
          assignmentId: "test-ux",
        }),
        {
          ok: true,
          kind: "retry",
          runId: f.original.runId,
          assignmentId: "test-ux",
        },
      );
      assert.equal(f.starts(), 0);
      assert.equal(f.state(), before);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test(
    "US9 " + round + ": a newer latest revision before confirmation needs a new comparison",
    async () => {
      const f = await restartFixture();
      await f.publish((d) => void (d.limits.maxSteps = 90));
      await f.publish((d) => void (d.limits.maxSteps = 80));
      const choice = await newRunChoice(f, "start-latest", "K3");
      assert.equal(choice.selectedRevision, 4);
      const compared = await compareRestart(f.deps, ctx, f.original.runId, "start-latest");
      assert.ok(compared.ok);
      assert.deepEqual(compared.comparison.changes, ["/limits"]);
      await f.publish((d) => void (d.limits.bugFixes = 1));
      const before = f.state();
      const refused = await confirmRestart(f.deps, ctx, choice);
      assert.ok(!refused.ok && refused.reason === "comparison-changed");
      assert.equal(refused.comparison.selectedRevision, 5);
      assert.equal(f.state(), before);
      f.setHead("H4");
      const renewed = await newRunChoice(f, "start-latest", "K4");
      const started = await confirmRestart(f.deps, ctx, renewed);
      assert.ok(started.ok && started.kind === "new-run");
      assert.deepEqual([started.run.revision, started.link.mode], [5, "start-latest"]);
      assert.deepEqual(await confirmRestart(f.deps, ctx, { ...renewed, requestId: "K5" }), {
        ok: false,
        reason: "consent-used",
      });
    },
  );
}

test("SC-010: reopened evidence, history and restarts agree and never cross projects", async () => {
  const reports = reportFixture();
  assert.deepEqual(
    await traceReport(reports.deps, ctx, final),
    await traceReport(reports.deps, ctx, final),
  );
  const foreign = await openReport(reports.deps, ctx, { runId: "S", artifactId: "secret-q" });
  assert.ok(!JSON.stringify(foreign).includes("Q-only"));
  assert.ok(!JSON.stringify(foreign).includes("Q/S"));
  const history = historyFixture();
  history.record(summary({ runId: "run-a" }));
  history.record(summary({ projectId: "Q", runId: "run-q", teamName: "Q secret" }));
  const listed = page(await listHistory(history.deps, ctx, {}));
  assert.deepEqual(listed, page(await listHistory(history.deps, ctx, {})));
  assert.ok(!JSON.stringify(listed).includes("Q secret"));
  const f = await restartFixture();
  f.setHead("H4");
  const choice = await newRunChoice(f, "rerun-snapshot", "K6");
  const first = await confirmRestart(f.deps, ctx, choice);
  const again = await confirmRestart(f.deps, ctx, choice);
  assert.ok(first.ok && first.kind === "new-run" && again.ok && again.kind === "new-run");
  assert.deepEqual([again.run.runId, again.replayed], [first.run.runId, true]);
  assert.deepEqual(await confirmRestart(f.deps, ctx, { ...choice, newBase: "H5" }), {
    ok: false,
    reason: "key-conflict",
  });
  assert.deepEqual(
    await restartChoices(f.deps, { projectId: "Q", actorId: "owner" }, f.original.runId),
    {
      ok: false,
      reason: "not-found",
    },
  );
});

test("review: reads revoked mid-flight, indirect parents and storage failures release nothing", async () => {
  const f = reportFixture();
  assert.deepEqual(await followParent(f.deps, ctx, final, "plan"), {
    availability: "denied",
    artifactId: "plan",
  });
  const direct = await followParent(f.deps, ctx, { runId: "R", artifactId: "review" }, "plan");
  assert.equal(direct.availability, "verified");
  f.fail("test");
  await assert.rejects(followParent(f.deps, ctx, final, "test"), /storage offline/);
  f.revokeDuringOpen();
  assert.deepEqual(await openReport(f.deps, ctx, final), { availability: "unavailable" });

  const h = historyFixture();
  h.record(summary({ runId: "run-a" }));
  h.revokeDuringRead("P");
  assert.deepEqual(await listHistory(h.deps, ctx, {}), { ok: false, reason: "unavailable" });
  const reopened = historyFixture();
  reopened.record(summary({ runId: "run-a" }));
  reopened.revokeDuringRead("P");
  assert.deepEqual(await openRun(reopened.deps, ctx, "run-a"), {
    ok: false,
    reason: "unavailable",
  });
});

test("review: only the owner restarts, consent covers the base and a changed replay conflicts", async () => {
  const f = await restartFixture();
  f.setHead("H4");
  const choice = await newRunChoice(f, "rerun-snapshot", "K7");
  const guest = { projectId: "P", actorId: "guest" };
  assert.deepEqual(await restartChoices(f.deps, guest, f.original.runId), {
    ok: false,
    reason: "not-found",
  });
  assert.deepEqual(await confirmRestart(f.deps, guest, choice), {
    ok: false,
    reason: "not-found",
  });
  f.setHead("H5");
  assert.deepEqual(await confirmRestart(f.deps, ctx, { ...choice, newBase: "H5" }), {
    ok: false,
    reason: "consent-required",
  });
  f.setHead("H4");
  const started = await confirmRestart(f.deps, ctx, choice);
  assert.ok(started.ok && started.kind === "new-run");
  assert.deepEqual(await confirmRestart(f.deps, ctx, { ...choice, sourceRevision: 99 }), {
    ok: false,
    reason: "key-conflict",
  });
  assert.equal(f.starts(), 1);
});

test("review: a reservation that never started is rechecked before any new start", async () => {
  const f = await restartFixture();
  const choice = await newRunChoice(f, "rerun-snapshot", "K8");
  assert.deepEqual(await confirmRestart(f.deps, ctx, choice), {
    ok: false,
    reason: "stale-head",
  });
  assert.equal(f.links().length, 1);
  f.setHead("H4");
  f.setSource({ uncertain: ["implement/a1"] });
  assert.deepEqual(await confirmRestart(f.deps, ctx, choice), {
    ok: false,
    reason: "uncertain-write",
  });
  f.setSource({ uncertain: [] });
  f.setCapabilities(["read-only", "edit-and-commit"]);
  assert.deepEqual(await confirmRestart(f.deps, ctx, choice), {
    ok: false,
    reason: "revoked-grant",
  });
  assert.equal(f.runs().length, 1);
  f.setCapabilities(["read-only", "isolated-test", "edit-and-commit"]);
  const started = await confirmRestart(f.deps, ctx, choice);
  assert.ok(started.ok && started.kind === "new-run" && !started.replayed);
  f.setSource({ uncertain: ["implement/a2"] });
  const replay = await confirmRestart(f.deps, ctx, choice);
  assert.ok(replay.ok && replay.kind === "new-run" && replay.replayed);
  assert.equal(replay.run.runId, started.run.runId);
});

test("review: resume and retry run through the control operation and report its refusal", async () => {
  const f = await restartFixture();
  const base = {
    sourceRunId: f.original.runId,
    sourceRevision: 2,
    selectedRevision: 2,
    comparisonDigest: "",
    newBase: "H3",
    consentRef: "",
  };
  f.setSource({ status: "paused", failed: ["test-ux"] });
  assert.deepEqual(
    await confirmRestart(f.deps, ctx, { ...base, mode: "resume", requestId: "C1" }),
    {
      ok: true,
      kind: "resume",
      runId: f.original.runId,
    },
  );
  const retry = {
    ...base,
    mode: "retry-assignment",
    requestId: "C2",
    assignmentId: "test-ux",
  } as const;
  assert.equal((await confirmRestart(f.deps, ctx, retry)).ok, true);
  assert.deepEqual(f.continued(), [
    { kind: "resume", runId: f.original.runId, requestId: "C1" },
    { kind: "retry", runId: f.original.runId, requestId: "C2", assignmentId: "test-ux" },
  ]);
  f.refuseControl();
  assert.deepEqual(await confirmRestart(f.deps, ctx, { ...retry, requestId: "C3" }), {
    ok: false,
    reason: "control-refused",
  });
  assert.equal(f.continued().length, 2);
});

test("review: a destination no longer allowed blocks the revision that binds it", async () => {
  const f = await restartFixture();
  await f.publish((d) => void (d.modelSlots.reasoning = { instanceId: "remote-x", model: "big" }));
  const blocked = await restartChoices(f.deps, ctx, f.original.runId);
  assert.ok(blocked.ok);
  assert.deepEqual(
    blocked.options.map((o) => (o.ok ? "ok" : o.reason)),
    ["not-paused", "nothing-to-retry", "ok", "provider-unavailable"],
  );
  f.setDestinations([{ instanceId: "remote-x", model: "big" }]);
  const allowed = await restartChoices(f.deps, ctx, f.original.runId);
  assert.ok(allowed.ok && allowed.options[3].ok);
});
