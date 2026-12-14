import assert from "node:assert/strict";
import test from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import { currentPointer, stagedPath } from "../installer/windows/install.ts";
import { reopen } from "../installer/windows/repair.ts";
import { evidenceConfirmation, uninstall } from "../installer/windows/uninstall.ts";
import { rollback, upgrade, type Migration } from "../installer/windows/upgrade.ts";
import { verifyRemoval } from "../installer/windows/verify-removal.ts";
import {
  decide,
  requiredCases,
  verdictFor,
  type Qualification,
} from "../scripts/qualify-release.ts";
import {
  chatPath,
  dirtyPath,
  lifecycleFixture,
  registrationId,
  release,
  reportPath,
} from "./support/lifecycle-fixtures.ts";
import { pilotMatrix, pilotPairing, withCase } from "./support/pilot-matrix.ts";
import { token } from "./support/records-fixtures.ts";

const migrations: Migration[] = [
  { from: 1, to: 2 },
  { from: 2, to: 3 },
];
const holder = "upgrade-1";

function next(version = "1.1.0", pairs?: { desktop: string; server: string }[]) {
  const { manifest, payload } = release(version, pairs);
  return { manifest, payload, migrations, targetSchema: 3, holder };
}

async function installed() {
  const f = lifecycleFixture();
  await f.installRelease("1.0.0");
  return { f };
}

function mine(f: ReturnType<typeof lifecycleFixture>) {
  return f.state().registrations.filter((r) => r.registrationId === registrationId);
}

function untouchedHost(f: ReturnType<typeof lifecycleFixture>) {
  const host = f.state();
  return [host.files[chatPath], host.files[dirtyPath], host.sessions, host.updateChannel];
}

test("T002: the fixture installs through the existing public install boundary", async () => {
  const { f } = await installed();
  assert.deepEqual(mine(f), [{ registrationId, version: "1.0.0", active: true }]);
  assert.equal(f.state().files[currentPointer], sha256("1.0.0"));
  assert.deepEqual((await reopen(f.reopenDeps, registrationId)).mode, "ready");
});

test("US1: an upgrade after a verified backup keeps one action and every report digest", async () => {
  const { f } = await installed();
  const before = untouchedHost(f);
  const reports = await f.upgradeDeps.data.reports();
  const request = next();
  const result = await upgrade(f.upgradeDeps, request);
  assert.ok(result.ok, JSON.stringify(result));
  assert.equal(result.upgrade.stage, "verified");
  assert.deepEqual(
    f.journalWrites.map((r) => r.stage).filter((s, i, all) => s !== all[i - 1]),
    ["detected", "staged", "quiesced", "backed-up", "migrated", "activated", "verified"],
  );
  assert.deepEqual(mine(f), [{ registrationId, version: "1.1.0", active: true }]);
  assert.equal(f.state().files[currentPointer], sha256("1.1.0"));
  for (const { reportId, digest } of reports) assert.equal(f.state().files[reportId], digest);
  assert.deepEqual(untouchedHost(f), before);
  assert.ok(f.effects.includes("stop:orchestra-worker"));
  assert.ok(!f.effects.includes("stop:t3-indexer"));
  assert.deepEqual(
    f.effects.filter((e) => e.startsWith("migrate")),
    ["migrate:1->2", "migrate:2->3"],
  );
  assert.ok(Object.hasOwn(f.state().files, stagedPath("1.0.0", "Orchestra/app/orchestra.js")));
  const writes = f.journalWrites.length;
  const effects = f.effects.length;
  const replay = await upgrade(f.upgradeDeps, request);
  assert.ok(replay.ok && replay.replayed);
  assert.deepEqual([f.journalWrites.length, f.effects.length], [writes, effects]);
  assert.equal((await reopen(f.reopenDeps, registrationId)).mode, "ready");
});

test("US1: T3 updates independently and a stale host proof is rechecked on resume", async () => {
  const { f } = await installed();
  const pairs = [
    { desktop: "0.9.4", server: "0.9.4" },
    { desktop: "0.9.5", server: "0.9.5" },
  ];
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, next("1.1.0", pairs)), /interrupted/);
  f.updateHost("0.9.6", "0.9.6");
  const writes = f.journalWrites.length;
  const stale = await upgrade(f.upgradeDeps, next("1.1.0", pairs));
  assert.ok(!stale.ok);
  assert.equal(stale.reason, "unsupported-host-pair");
  assert.equal(f.journalWrites.length, writes);
  f.updateHost("0.9.5", "0.9.5");
  const resumed = await upgrade(f.upgradeDeps, next("1.1.0", pairs));
  assert.ok(resumed.ok, JSON.stringify(resumed));
  assert.deepEqual(resumed.upgrade.hostPair, { desktop: "0.9.5", server: "0.9.5" });
  assert.deepEqual(
    f.effects.filter((e) => e.startsWith("migrate")),
    ["migrate:1->2", "migrate:2->3", "migrate:2->3"],
  );
});

for (const round of ["first", "repeat"]) {
  test("US2 " + round + ": a half-done migration suspends new work and keeps chat", async () => {
    const { f } = await installed();
    const request = next();
    f.interruptMigrationTo(3);
    await assert.rejects(upgrade(f.upgradeDeps, request), /interrupted/);
    const snapshot = f.snapshot();
    const first = await reopen(f.reopenDeps, registrationId);
    const again = await reopen(f.reopenDeps, registrationId);
    assert.deepEqual(again, first);
    assert.equal(f.snapshot(), snapshot);
    assert.equal(first.mode, "suspended");
    assert.equal(first.newWork, false);
    assert.deepEqual(first.reasons, ["upgrade-incomplete"]);
    assert.deepEqual(first.actions, ["resume-upgrade", "roll-back"]);
    assert.equal(f.state().files[chatPath], sha256("hello from an earlier chat"));
    const restored = await rollback(f.upgradeDeps, { holder });
    assert.ok(restored.ok, JSON.stringify(restored));
    assert.equal(restored.upgrade.stage, "rolled-back");
    assert.equal(await f.upgradeDeps.data.schemaVersion(), 1);
    assert.deepEqual(mine(f), [{ registrationId, version: "1.0.0", active: true }]);
    assert.equal((await reopen(f.reopenDeps, registrationId)).mode, "ready");
  });

  test("US2 " + round + ": an incompatible T3 update is reported without a downgrade", async () => {
    const { f } = await installed();
    f.updateHost("0.10.0", "0.10.0");
    const snapshot = f.snapshot();
    const first = await reopen(f.reopenDeps, registrationId);
    assert.deepEqual(await reopen(f.reopenDeps, registrationId), first);
    assert.deepEqual(first, {
      mode: "suspended",
      version: "1.0.0",
      reasons: ["incompatible-host"],
      actions: ["update-orchestra"],
      newWork: false,
    });
    assert.equal(f.snapshot(), snapshot);
    const refused = await upgrade(f.upgradeDeps, next());
    assert.ok(!refused.ok);
    assert.equal(refused.reason, "unsupported-host-pair");
    assert.deepEqual([f.state().desktop, f.state().updateChannel], ["0.10.0", "stable"]);
  });
}

for (const round of ["fresh", "repeat"]) {
  test("US3 " + round + ": newer evidence forces forward repair instead of rollback", async () => {
    const { f } = await installed();
    const request = next();
    const original = f.state().files[reportPath];
    const backup = await f.upgradeDeps.data.digest();
    f.afterActivate(() => {
      f.write("Orchestra/data/reports/after-upgrade.md", "# New run\nSaved after activation");
      f.write(reportPath, "# Report\nRewritten by a faulty migration");
    });
    const failed = await upgrade(f.upgradeDeps, request);
    assert.ok(!failed.ok);
    assert.deepEqual([failed.reason, failed.item], ["verification-failed", reportPath]);
    const reopened = await reopen(f.reopenDeps, registrationId);
    assert.deepEqual([reopened.newWork, reopened.actions], [false, ["resume-upgrade"]]);
    for (let attempt = 0; attempt < 2; attempt++) {
      const refused = await rollback(f.upgradeDeps, { holder });
      assert.ok(!refused.ok);
      assert.equal(refused.reason, "newer-writes");
    }
    assert.ok(!f.effects.includes("restore"));
    assert.notEqual(await f.upgradeDeps.data.digest(), backup);
    assert.ok(Object.hasOwn(f.state().files, "Orchestra/data/reports/after-upgrade.md"));
    f.write(reportPath, "# Report\nPlan approved");
    assert.equal(f.state().files[reportPath], original);
    const repaired = await upgrade(f.upgradeDeps, request);
    assert.ok(repaired.ok, JSON.stringify(repaired));
    assert.equal((await reopen(f.reopenDeps, registrationId)).newWork, true);
    const late = await rollback(f.upgradeDeps, { holder });
    assert.ok(!late.ok);
    assert.equal(late.reason, "newer-writes");
    assert.ok(Object.hasOwn(f.state().files, "Orchestra/data/reports/after-upgrade.md"));
  });
}

test("US3: a crash after the switch resumes forward and never rolls back newer work", async () => {
  const { f } = await installed();
  const request = next();
  f.afterActivate(() => {
    f.write("Orchestra/data/reports/after-upgrade.md", "# New run");
    throw new Error("crashed after switching");
  });
  await assert.rejects(upgrade(f.upgradeDeps, request), /crashed/);
  assert.equal(f.journalWrites.at(-1)?.stage, "migrated");
  const reopened = await reopen(f.reopenDeps, registrationId);
  assert.deepEqual([reopened.newWork, reopened.actions], [false, ["resume-upgrade"]]);
  const refused = await rollback(f.upgradeDeps, { holder });
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "newer-writes");
  const resumed = await upgrade(f.upgradeDeps, request);
  assert.ok(resumed.ok, JSON.stringify(resumed));
  assert.equal(resumed.upgrade.stage, "verified");
  assert.ok(Object.hasOwn(f.state().files, "Orchestra/data/reports/after-upgrade.md"));
});

test("review: data written while an upgrade was suspended is carried forward, never rolled back", async () => {
  const { f } = await installed();
  const request = next();
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, request), /interrupted/);
  f.write("Orchestra/data/reports/stray.md", "written while suspended");
  assert.deepEqual((await reopen(f.reopenDeps, registrationId)).actions, ["resume-upgrade"]);
  const resumed = await upgrade(f.upgradeDeps, request);
  assert.ok(resumed.ok, JSON.stringify(resumed));
  assert.equal(resumed.upgrade.newerWrites, true);
  const refused = await rollback(f.upgradeDeps, { holder });
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "newer-writes");
  assert.equal(
    f.state().files["Orchestra/data/reports/stray.md"],
    sha256("written while suspended"),
  );
});

test("US4: uninstall keeping data removes the action and preserves session, reports and worktree", async () => {
  const { f } = await installed();
  f.write("Orchestra/notes.txt", "user notes");
  const before = f.state();
  const result = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.ok(result.ok, JSON.stringify(result));
  const { uninstall: record } = result;
  assert.equal(record.stage, "complete");
  assert.deepEqual(mine(f), []);
  assert.equal(f.state().files[currentPointer], undefined);
  assert.deepEqual(record.remainingPaths, ["Orchestra/notes.txt"]);
  assert.deepEqual(record.retainedReports, [reportPath, "Orchestra/data/reports/run-2.md"].sort());
  assert.deepEqual(record.workerIds, ["orchestra-worker"]);
  for (const path of [reportPath, chatPath, dirtyPath, "Orchestra/notes.txt"])
    assert.equal(f.state().files[path], before.files[path]);
  assert.deepEqual(
    [f.state().sessions, f.state().updateChannel, f.state().preferences],
    [before.sessions, before.updateChannel, before.preferences],
  );
  assert.deepEqual([record.check?.ownedLeft, record.check?.clean], [[], true]);
  const effects = f.effects.length;
  const repeat = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.ok(repeat.ok);
  assert.equal(repeat.uninstall.stage, "complete");
  assert.deepEqual(f.effects.slice(effects), []);
  assert.equal((await reopen(f.reopenDeps, registrationId)).mode, "not-installed");
});

for (const round of ["first", "repeat"]) {
  test(
    "US5 " + round + ": an unsettled writer or a redirected location stops before any change",
    async () => {
      const writer = await installed();
      writer.f.workers[0] = { workerId: "orchestra-worker", owned: true, state: "uncertain" };
      const before = writer.f.snapshot();
      const request = { holder, dataChoice: { kind: "retain" } as const };
      for (let attempt = 0; attempt < 2; attempt++) {
        const refused = await uninstall(writer.f.uninstallDeps, request);
        assert.deepEqual(refused, {
          ok: false,
          reason: "uncertain-writer",
          item: "orchestra-worker",
        });
      }
      assert.equal(writer.f.snapshot(), before);
      assert.deepEqual(writer.f.effects, []);
      const linked = await installed();
      linked.f.links.push("Orchestra/versions/1.0.0");
      const snapshot = linked.f.snapshot();
      const redirected = await uninstall(linked.f.uninstallDeps, request);
      assert.deepEqual(redirected, {
        ok: false,
        reason: "redirected-location",
        item: "Orchestra/versions/1.0.0",
      });
      assert.equal(linked.f.snapshot(), snapshot);
      assert.deepEqual(linked.f.effects, []);
    },
  );
}

test("US5: an edited owned file and a stubborn worker are named, not removed or ignored", async () => {
  const { f } = await installed();
  const edited = stagedPath("1.0.0", "Orchestra/app/action.json");
  f.write(edited, "user edit");
  const result = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.ok(result.ok);
  assert.deepEqual(result.uninstall.remainingPaths, [edited]);
  assert.equal(f.state().files[edited], sha256("user edit"));
  const stuck = await installed();
  stuck.f.stubbornWorkers();
  const refused = await uninstall(stuck.f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.deepEqual(refused, { ok: false, reason: "uncertain-writer", item: "orchestra-worker" });
  assert.deepEqual(mine(stuck.f).length, 1);
});

for (const round of ["fresh", "repeat"]) {
  test(
    "US6 " + round + ": a cancelled data removal keeps reports readable without the action",
    async () => {
      const { f } = await installed();
      f.links.push("Orchestra/data/shared");
      f.write("Orchestra/data/shared/team.md", "outside report");
      const baseline = f.state();
      const reports = [reportPath, "Orchestra/data/reports/run-2.md"].sort();
      const stale = evidenceConfirmation(
        { scope: "project-P", items: [{ evidenceId: "stale.md", digest: sha256("x") }] },
        sha256,
      );
      for (const confirmation of [null, stale]) {
        const result = await uninstall(f.uninstallDeps, {
          holder,
          dataChoice: { kind: "remove", confirmation },
        });
        assert.ok(result.ok);
        assert.equal(result.uninstall.dataChoice, "retain");
        assert.deepEqual(result.uninstall.retainedReports, reports);
        assert.ok(result.uninstall.remainingPaths.includes("Orchestra/data/shared"));
      }
      assert.ok(!f.effects.includes("remove-evidence"));
      assert.equal(mine(f).length, 0);
      const retained = (await f.uninstallDeps.evidence()).items;
      assert.deepEqual(retained.map((e) => e.evidenceId).sort(), reports);
      const check = verifyRemoval({
        baseline,
        after: f.state(),
        registrationId,
        ownedPaths: [currentPointer],
        retained: retained.map((e) => ({ ...e, digest: baseline.files[e.evidenceId] })),
        evidenceAfter: retained,
      });
      assert.deepEqual([check.clean, check.unreadableReports, check.changes], [true, [], []]);
      assert.equal(f.state().files["Orchestra/data/shared/team.md"], sha256("outside report"));
      assert.equal(f.state().files[dirtyPath], baseline.files[dirtyPath]);
    },
  );
}

test("US6: confirmed removal deletes only the exact evidence that was shown", async () => {
  const { f } = await installed();
  f.write("Orchestra/data/notes.md", "private notes");
  const shown = await f.uninstallDeps.evidence();
  const result = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "remove", confirmation: evidenceConfirmation(shown, sha256) },
  });
  assert.ok(result.ok);
  assert.deepEqual([result.uninstall.dataChoice, result.uninstall.retainedReports], ["remove", []]);
  assert.equal(f.state().files[reportPath], undefined);
  assert.equal(f.state().files[dirtyPath], sha256("uncommitted work"));
  assert.equal(f.state().files["Orchestra/data/notes.md"], sha256("private notes"));
});

test("US7: complete live evidence for all 25 cases qualifies only that exact pairing", () => {
  const { qualification, evidence } = pilotMatrix();
  assert.equal(requiredCases.length, 25);
  assert.deepEqual([requiredCases[0], requiredCases[24]], ["A01", "A25"]);
  const decision = decide(qualification, evidence);
  assert.deepEqual(decision, {
    pairing: pilotPairing,
    decision: "qualified",
    failures: [],
    limitations: qualification.limitations,
  });
});

for (const round of ["first", "repeat"]) {
  test(
    "US8 " + round + ": missing evidence or a destructive regression keeps it unqualified",
    () => {
      const { qualification, evidence } = pilotMatrix();
      const missing = withCase(qualification, "A07", null);
      const destructive = withCase(missing, "A25", {
        verdict: "fail",
        destructive: true,
        recoveryOwner: "installer-owner",
      });
      const first = decide(destructive, evidence);
      assert.deepEqual(decide(destructive, evidence), first);
      assert.equal(first.decision, "unqualified");
      assert.deepEqual(first.failures, [
        {
          caseId: "A25",
          reason: "destructive-regression",
          detail: null,
          recoveryOwner: "installer-owner",
        },
        { caseId: "A07", reason: "missing", detail: null, recoveryOwner: "release-maintainer" },
      ]);
    },
  );
}

test("US8: incompatible, untested, simulated and unverified evidence stay distinct", () => {
  const { qualification, evidence } = pilotMatrix();
  const incompatible = decide(
    withCase(qualification, "A02", { verdict: "incompatible" }),
    evidence,
  );
  assert.deepEqual(
    [incompatible.decision, incompatible.failures.map((f) => f.reason)],
    ["incompatible", ["incompatible"]],
  );
  const cases: [Partial<Qualification["caseResults"][number]>, string][] = [
    [{ verdict: "untested" }, "untested"],
    [{ provenance: "simulated" }, "simulated"],
    [{ evidenceDigest: sha256("edited") }, "unverified-evidence"],
    [{ evidenceRef: "evidence/unlinked.json" }, "unverified-evidence"],
  ];
  for (const [change, reason] of cases) {
    const decision = decide(withCase(qualification, "A02", change), evidence);
    assert.deepEqual(
      [decision.decision, decision.failures.map((f) => f.reason)],
      ["unqualified", [reason]],
    );
  }
  const duplicate = {
    ...qualification,
    caseResults: [...qualification.caseResults, qualification.caseResults[3]],
  };
  assert.deepEqual(
    decide(duplicate, evidence).failures.map((f) => [f.caseId, f.reason]),
    [["A04", "conflicting"]],
  );
  const unapproved = {
    ...qualification,
    approvals: { ...qualification.approvals, spending: false },
    rollbackPlan: null,
    cleanupVerified: false,
  };
  assert.deepEqual(
    decide(unapproved, evidence).failures.map((f) => [f.reason, f.detail]),
    [
      ["missing-approval", "spending"],
      ["missing-rollback", null],
      ["missing-cleanup", null],
    ],
  );
});

for (const round of ["fresh", "repeat"]) {
  test("US9 " + round + ": a new server build or candidate inherits no prior pass", () => {
    const { qualification, evidence } = pilotMatrix();
    const decisions = [decide(qualification, evidence)];
    assert.equal(verdictFor(decisions, pilotPairing)?.decision, "qualified");
    for (const change of [{ serverBuild: "0.9.5" }, { candidateDigest: sha256("rebuilt") }]) {
      const pairing = { ...pilotPairing, ...change };
      assert.equal(verdictFor(decisions, pairing), undefined);
      const reused = decide({ ...qualification, ...change }, evidence);
      assert.equal(reused.decision, "unqualified");
      assert.equal(reused.failures.length, 25);
      assert.ok(reused.failures.every((f) => f.reason === "stale"));
    }
  });
}

test("SC-010: reopened records agree with the original outcomes and expose nothing private", async () => {
  const { f } = await installed();
  f.write(dirtyPath, "uncommitted " + token);
  const request = next();
  const upgraded = await upgrade(f.upgradeDeps, request);
  assert.ok(upgraded.ok);
  assert.deepEqual(await f.upgradeDeps.journal.read(), upgraded.upgrade);
  const removed = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.ok(removed.ok);
  assert.equal(removed.uninstall.stage, "complete");
  assert.deepEqual(f.uninstalls.at(-1), removed.uninstall);
  const { qualification, evidence } = pilotMatrix();
  const decision = decide(withCase(qualification, "A07", null), evidence);
  const reopened = decide(structuredClone(withCase(qualification, "A07", null)), evidence);
  assert.deepEqual(reopened, decision);
  const text = JSON.stringify([upgraded, removed, decision]);
  for (const secret of [token, dirtyPath, chatPath, "T3/", "Repo/"])
    assert.ok(!text.includes(secret), secret);
});

test("review: lock contention, invalid manifests and a different in-progress upgrade change nothing", async () => {
  const { f } = await installed();
  f.holdLock();
  const before = f.snapshot();
  assert.deepEqual(await upgrade(f.upgradeDeps, next()), { ok: false, reason: "locked" });
  assert.deepEqual(await uninstall(f.uninstallDeps, { holder, dataChoice: { kind: "retain" } }), {
    ok: false,
    reason: "locked",
  });
  assert.deepEqual(await upgrade(f.upgradeDeps, { ...next(), manifest: { protocol: 2 } }), {
    ok: false,
    reason: "invalid-manifest",
  });
  assert.equal(f.snapshot(), before);
  assert.deepEqual(f.effects, []);
  const empty = lifecycleFixture();
  assert.deepEqual(
    await uninstall(empty.uninstallDeps, { holder, dataChoice: { kind: "retain" } }),
    {
      ok: false,
      reason: "not-installed",
    },
  );
});

test("review: a second version cannot start while an upgrade has changed data", async () => {
  const { f } = await installed();
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, next()), /interrupted/);
  const other = await upgrade(f.upgradeDeps, next("1.2.0"));
  assert.ok(!other.ok);
  assert.deepEqual([other.reason, other.item], ["upgrade-in-progress", "1.1.0"]);
});

test("review #1: a report committed just before restore stops the rollback", async () => {
  const { f } = await installed();
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, next()), /interrupted/);
  f.beforeRestore(() => f.write("Orchestra/data/reports/late.md", "# Late run"));
  const refused = await rollback(f.upgradeDeps, { holder });
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "newer-writes");
  assert.ok(!f.effects.includes("restore"));
  assert.equal(f.state().files["Orchestra/data/reports/late.md"], sha256("# Late run"));
  assert.deepEqual(
    [f.journalWrites.at(-1)?.stage, f.journalWrites.at(-1)?.newerWrites],
    ["recovery-required", true],
  );
  assert.deepEqual((await reopen(f.reopenDeps, registrationId)).actions, ["resume-upgrade"]);
});

test("review #2: an interrupted rollback stays suspended and can be finished", async () => {
  const { f } = await installed();
  assert.ok((await upgrade(f.upgradeDeps, next())).ok);
  f.afterActivate(() => {
    throw new Error("crashed while switching back");
  });
  await assert.rejects(rollback(f.upgradeDeps, { holder }), /crashed/);
  assert.equal(f.journalWrites.at(-1)?.stage, "rolling-back");
  const reopened = await reopen(f.reopenDeps, registrationId);
  assert.deepEqual(
    [reopened.newWork, reopened.reasons.includes("rollback-incomplete"), reopened.actions],
    [false, true, ["roll-back"]],
  );
  const resumed = await upgrade(f.upgradeDeps, next());
  assert.deepEqual([resumed.ok, !resumed.ok && resumed.reason], [false, "rollback-in-progress"]);
  const finished = await rollback(f.upgradeDeps, { holder });
  assert.ok(finished.ok, JSON.stringify(finished));
  assert.deepEqual(mine(f), [{ registrationId, version: "1.0.0", active: true }]);
  assert.equal(await f.upgradeDeps.data.schemaVersion(), 1);
  assert.equal((await reopen(f.reopenDeps, registrationId)).mode, "ready");
});

test("review #3: a migration committed before its journal entry is adopted, not misread", async () => {
  const { f } = await installed();
  f.interruptMigrationTo(3, true);
  await assert.rejects(upgrade(f.upgradeDeps, next()), /committed/);
  assert.equal(f.journalWrites.at(-1)?.schemaVersion, 2);
  const resumed = await upgrade(f.upgradeDeps, next());
  assert.ok(resumed.ok, JSON.stringify(resumed));
  assert.deepEqual([resumed.upgrade.schemaVersion, resumed.upgrade.newerWrites], [3, false]);
  assert.deepEqual(
    f.effects.filter((e) => e.startsWith("migrate")),
    ["migrate:1->2", "migrate:2->3"],
  );
  assert.ok((await rollback(f.upgradeDeps, { holder })).ok);
});

test("review #4: a report saved while workers stop is verified after the upgrade", async () => {
  const { f } = await installed();
  const late = "Orchestra/data/reports/run-3.md";
  f.onStop(() => f.write(late, "# Saved during shutdown"));
  f.afterActivate(() => f.write(late, "# Damaged by migration"));
  const result = await upgrade(f.upgradeDeps, next());
  assert.ok(!result.ok);
  assert.deepEqual([result.reason, result.item], ["verification-failed", late]);
});

test("review #5: resuming with a different package or plan is refused before any change", async () => {
  const { f } = await installed();
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, next()), /interrupted/);
  const writes = f.journalWrites.length;
  const effects = f.effects.length;
  const other = next();
  const renamed = { ...other, manifest: { ...other.manifest, registrationId: "orchestra.other" } };
  for (const request of [renamed, { ...other, targetSchema: 2 }]) {
    const refused = await upgrade(f.upgradeDeps, request);
    assert.ok(!refused.ok);
    assert.equal(refused.reason, "request-mismatch");
  }
  assert.deepEqual([f.journalWrites.length, f.effects.length], [writes, effects]);
  assert.equal(mine(f).length, 1);
});

test("review #6: activation rechecks the host and success requires an intact payload", async () => {
  const moved = await installed();
  moved.f.onStop(() => moved.f.updateHost("0.10.0", "0.10.0"));
  const refused = await upgrade(moved.f.upgradeDeps, next());
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "unsupported-host-pair");
  assert.deepEqual(mine(moved.f), [{ registrationId, version: "1.0.0", active: true }]);
  const pointer = await installed();
  pointer.f.afterActivate(() => pointer.f.write(currentPointer, "elsewhere"));
  const damaged = await upgrade(pointer.f.upgradeDeps, next());
  assert.ok(!damaged.ok);
  assert.equal(damaged.reason, "payload-damaged");
  const deleted = await installed();
  deleted.f.drop(stagedPath("1.0.0", "Orchestra/app/orchestra.js"));
  const reopened = await reopen(deleted.f.reopenDeps, registrationId);
  assert.deepEqual([reopened.newWork, reopened.reasons], [false, ["payload-damaged"]]);
});

test("review #7: two simultaneous identical upgrades run once", async () => {
  const { f } = await installed();
  const results = await Promise.all([
    upgrade(f.upgradeDeps, next()),
    upgrade(f.upgradeDeps, next()),
  ]);
  assert.deepEqual(results.map((r) => r.ok).sort(), [false, true]);
  assert.ok(results.some((r) => !r.ok && r.reason === "locked"));
  assert.deepEqual(
    f.effects.filter((e) => e === "backup" || e.startsWith("migrate")),
    ["backup", "migrate:1->2", "migrate:2->3"],
  );
});

test("review #8: a rejected package or unsettled writer leaves the installation usable", async () => {
  const { f } = await installed();
  const unsigned = { ...next(), payload: { ...next().payload, signature: "invalid" as const } };
  const refused = await upgrade(f.upgradeDeps, unsigned);
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "invalid-signature");
  f.workers[0] = { workerId: "orchestra-worker", owned: true, state: "uncertain" };
  const writer = await upgrade(f.upgradeDeps, next());
  assert.deepEqual(writer, { ok: false, reason: "uncertain-writer", item: "orchestra-worker" });
  assert.deepEqual([f.journalWrites, f.effects], [[], []]);
  assert.equal((await reopen(f.reopenDeps, registrationId)).mode, "ready");
  f.workers[0] = { workerId: "orchestra-worker", owned: true, state: "running" };
  assert.ok((await upgrade(f.upgradeDeps, next("1.2.0"))).ok);
});

test("review #9 #17: uninstall trusts only installed manifests and reports links, not their contents", async () => {
  const { f } = await installed();
  const stray = stagedPath("1.0.0", "Orchestra/app/extra.js");
  f.write(stray, "not part of the package");
  f.links.push("Orchestra/cache");
  f.write("Orchestra/cache/private-name.txt", "behind a link");
  const result = await uninstall(f.uninstallDeps, { holder, dataChoice: { kind: "retain" } });
  assert.ok(result.ok);
  assert.equal(f.state().files[stray], sha256("not part of the package"));
  assert.deepEqual(result.uninstall.remainingPaths, ["Orchestra/cache", stray]);
  assert.ok(!JSON.stringify(result).includes("private-name"));
});

test("review #10: a link or replacement registration appearing mid-uninstall is not followed", async () => {
  const linked = await installed();
  linked.f.onStop(() => linked.f.links.push("Orchestra/versions/1.0.0"));
  const redirected = await uninstall(linked.f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.deepEqual(redirected, {
    ok: false,
    reason: "redirected-location",
    item: "Orchestra/versions/1.0.0",
  });
  assert.ok(!linked.f.effects.some((e) => e.startsWith("remove:") || e.startsWith("unregister")));
  const replaced = await installed();
  replaced.f.hook("beforeUnregister", () => replaced.f.replaceRegistration("2.0.0"));
  const stopped = await uninstall(replaced.f.uninstallDeps, {
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.ok(!stopped.ok);
  assert.deepEqual([stopped.reason, stopped.item], ["registration-mismatch", "1.0.0"]);
  assert.deepEqual(mine(replaced.f), [{ registrationId, version: "2.0.0", active: true }]);
  assert.ok(!replaced.f.effects.some((e) => e.startsWith("remove:")));
});

test("review #11 #12: only eligible evidence is listed and a replaced report is not deleted", async () => {
  const { f } = await installed();
  assert.ok((await upgrade(f.upgradeDeps, next())).ok);
  f.write("Orchestra/data/notes.md", "private notes");
  const shown = await f.uninstallDeps.evidence();
  f.hook("beforeEvidenceRemoval", () => f.write(reportPath, "# Replaced report"));
  const result = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "remove", confirmation: evidenceConfirmation(shown, sha256) },
  });
  assert.ok(result.ok);
  assert.deepEqual(result.uninstall.retainedReports, [reportPath]);
  assert.equal(result.uninstall.stage, "needs-attention");
  assert.equal(f.state().files[reportPath], sha256("# Replaced report"));
  assert.equal(f.state().files["Orchestra/data/notes.md"], sha256("private notes"));
  assert.ok(Object.hasOwn(f.state().files, "Orchestra/data/schema"));
});

test("review #13: uninstall retires upgrade recovery so nothing can be resumed", async () => {
  const { f } = await installed();
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, next()), /interrupted/);
  const removed = await uninstall(f.uninstallDeps, { holder, dataChoice: { kind: "retain" } });
  assert.ok(removed.ok);
  assert.equal((await reopen(f.reopenDeps, registrationId)).mode, "not-installed");
  const resumed = await upgrade(f.upgradeDeps, next());
  assert.deepEqual([resumed.ok, !resumed.ok && resumed.reason], [false, "not-installed"]);
  assert.deepEqual(mine(f), []);
});

test("review #14: a recreated owned file keeps the uninstall from reporting complete", async () => {
  const { f } = await installed();
  const shown = await f.uninstallDeps.evidence();
  f.hook("beforeEvidenceRemoval", () => f.write(currentPointer, "1.0.0"));
  const result = await uninstall(f.uninstallDeps, {
    holder,
    dataChoice: { kind: "remove", confirmation: evidenceConfirmation(shown, sha256) },
  });
  assert.ok(result.ok);
  assert.deepEqual(
    [result.uninstall.stage, result.uninstall.check?.ownedLeft],
    ["needs-attention", [currentPointer]],
  );
});

test("review #15: evidence must attest the case and pairing it is claimed for", () => {
  const { qualification, evidence } = pilotMatrix();
  const moved = {
    ...qualification,
    serverBuild: "0.9.9",
    caseResults: qualification.caseResults.map((r) => ({ ...r, serverBuild: "0.9.9" })),
  };
  const relabelled = decide(moved, evidence);
  assert.equal(relabelled.decision, "unqualified");
  assert.ok(relabelled.failures.every((f) => f.reason === "unverified-evidence"));
  const first = qualification.caseResults[0];
  const reused = {
    ...qualification,
    caseResults: qualification.caseResults.map((r) => ({
      ...r,
      evidenceRef: first.evidenceRef,
      evidenceDigest: first.evidenceDigest,
    })),
  };
  const shared = decide(reused, evidence);
  assert.equal(shared.failures.length, 24);
  assert.ok(shared.failures.every((f) => f.reason === "unverified-evidence"));
});

test("review #16: missing approvals, digests or identities never qualify", () => {
  const { qualification, evidence } = pilotMatrix();
  const gaps = decide(
    { ...qualification, approvals: {} as Qualification["approvals"], candidateDigest: "" },
    evidence,
  );
  assert.deepEqual(
    gaps.failures.filter((f) => f.caseId === null).map((f) => [f.reason, f.detail]),
    [
      ["invalid-record", "candidateDigest"],
      ["missing-approval", "access"],
      ["missing-approval", "spending"],
      ["missing-approval", "workspace"],
      ["missing-approval", "rollback"],
    ],
  );
  const undigested = withCase(qualification, "A03", {
    evidenceRef: "evidence/none.json",
    evidenceDigest: undefined as unknown as string,
  });
  const missing = decide(
    { ...undigested, evidenceRefs: [...undigested.evidenceRefs, "evidence/none.json"] },
    evidence,
  );
  assert.deepEqual(
    missing.failures.map((f) => [f.caseId, f.reason]),
    [["A03", "unverified-evidence"]],
  );
});

test("review #17: a destructive duplicate names its own owner and limitations are redacted", () => {
  const { qualification, evidence } = pilotMatrix();
  const a05 = qualification.caseResults.find((r) => r.caseId === "A05");
  assert.ok(a05);
  const doubled = {
    ...qualification,
    limitations: ["Pilot key " + token + " expires"],
    caseResults: [
      ...qualification.caseResults,
      { ...a05, verdict: "fail" as const, destructive: true, recoveryOwner: "data-owner" },
    ],
  };
  const decision = decide(doubled, evidence);
  assert.deepEqual(decision.failures[0], {
    caseId: "A05",
    reason: "destructive-regression",
    detail: null,
    recoveryOwner: "data-owner",
  });
  assert.ok(!JSON.stringify(decision).includes(token));
});
