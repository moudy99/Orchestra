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
  const old = await f.installRelease("1.0.0");
  return { f, old };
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
  f.known(request.manifest);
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
  assert.equal(stale.reason, "unsupported-host");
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
    const { f, old } = await installed();
    const request = next();
    f.known(request.manifest);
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
    const restored = await rollback(f.upgradeDeps, { manifest: old, holder });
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
    assert.equal(refused.reason, "unsupported-host");
    assert.deepEqual([f.state().desktop, f.state().updateChannel], ["0.10.0", "stable"]);
  });
}

for (const round of ["fresh", "repeat"]) {
  test("US3 " + round + ": newer evidence forces forward repair instead of rollback", async () => {
    const { f, old } = await installed();
    const request = next();
    f.known(request.manifest);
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
      const refused = await rollback(f.upgradeDeps, { manifest: old, holder });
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
    const late = await rollback(f.upgradeDeps, { manifest: old, holder });
    assert.ok(!late.ok);
    assert.equal(late.reason, "newer-writes");
    assert.ok(Object.hasOwn(f.state().files, "Orchestra/data/reports/after-upgrade.md"));
  });
}

test("US3: a crash after the switch resumes forward and never rolls back newer work", async () => {
  const { f, old } = await installed();
  const request = next();
  f.known(request.manifest);
  f.afterActivate(() => {
    f.write("Orchestra/data/reports/after-upgrade.md", "# New run");
    throw new Error("crashed after switching");
  });
  await assert.rejects(upgrade(f.upgradeDeps, request), /crashed/);
  assert.equal(f.journalWrites.at(-1)?.stage, "migrated");
  const reopened = await reopen(f.reopenDeps, registrationId);
  assert.deepEqual([reopened.newWork, reopened.actions], [false, ["resume-upgrade"]]);
  const refused = await rollback(f.upgradeDeps, { manifest: old, holder });
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "newer-writes");
  const resumed = await upgrade(f.upgradeDeps, request);
  assert.ok(resumed.ok, JSON.stringify(resumed));
  assert.equal(resumed.upgrade.stage, "verified");
  assert.ok(Object.hasOwn(f.state().files, "Orchestra/data/reports/after-upgrade.md"));
});

test("review: data written while an upgrade was suspended is carried forward, never rolled back", async () => {
  const { f, old } = await installed();
  const request = next();
  f.known(request.manifest);
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, request), /interrupted/);
  f.write("Orchestra/data/reports/stray.md", "written while suspended");
  assert.deepEqual((await reopen(f.reopenDeps, registrationId)).actions, ["resume-upgrade"]);
  const resumed = await upgrade(f.upgradeDeps, request);
  assert.ok(resumed.ok, JSON.stringify(resumed));
  assert.equal(resumed.upgrade.newerWrites, true);
  const refused = await rollback(f.upgradeDeps, { manifest: old, holder });
  assert.ok(!refused.ok);
  assert.equal(refused.reason, "newer-writes");
  assert.equal(
    f.state().files["Orchestra/data/reports/stray.md"],
    sha256("written while suspended"),
  );
});

test("US4: uninstall keeping data removes the action and preserves session, reports and worktree", async () => {
  const { f, old } = await installed();
  f.write("Orchestra/notes.txt", "user notes");
  const before = f.state();
  const result = await uninstall(f.uninstallDeps, {
    manifests: [old],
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
  assert.deepEqual(record.check?.leftovers, ["Orchestra/notes.txt"]);
  const effects = f.effects.length;
  const repeat = await uninstall(f.uninstallDeps, {
    manifests: [old],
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
      const request = { manifests: [writer.old], holder, dataChoice: { kind: "retain" } as const };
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
      const redirected = await uninstall(linked.f.uninstallDeps, {
        ...request,
        manifests: [linked.old],
      });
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
  const { f, old } = await installed();
  const edited = stagedPath("1.0.0", "Orchestra/app/action.json");
  f.write(edited, "user edit");
  const result = await uninstall(f.uninstallDeps, {
    manifests: [old],
    holder,
    dataChoice: { kind: "retain" },
  });
  assert.ok(result.ok);
  assert.deepEqual(result.uninstall.remainingPaths, [edited]);
  assert.equal(f.state().files[edited], sha256("user edit"));
  const stuck = await installed();
  stuck.f.stubbornWorkers();
  const refused = await uninstall(stuck.f.uninstallDeps, {
    manifests: [stuck.old],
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
      const { f, old } = await installed();
      f.links.push("Orchestra/data/shared");
      f.write("Orchestra/data/shared/team.md", "outside report");
      const baseline = f.state();
      const reports = [reportPath, "Orchestra/data/reports/run-2.md"].sort();
      for (const confirmation of [null, evidenceConfirmation(["stale.md"], sha256)]) {
        const result = await uninstall(f.uninstallDeps, {
          manifests: [old],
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
      const check = verifyRemoval(baseline, f.state(), registrationId, reports);
      assert.deepEqual([check.clean, check.unreadableReports, check.changes], [true, [], []]);
      assert.equal(f.state().files["Orchestra/data/shared/team.md"], sha256("outside report"));
      assert.equal(f.state().files[dirtyPath], baseline.files[dirtyPath]);
    },
  );
}

test("US6: confirmed removal deletes only the exact evidence that was shown", async () => {
  const { f, old } = await installed();
  const reports = [reportPath, "Orchestra/data/reports/run-2.md"];
  const result = await uninstall(f.uninstallDeps, {
    manifests: [old],
    holder,
    dataChoice: { kind: "remove", confirmation: evidenceConfirmation(reports, sha256) },
  });
  assert.ok(result.ok);
  assert.deepEqual([result.uninstall.dataChoice, result.uninstall.retainedReports], ["remove", []]);
  assert.equal(f.state().files[reportPath], undefined);
  assert.equal(f.state().files[dirtyPath], sha256("uncommitted work"));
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
  const { f, old } = await installed();
  f.write(dirtyPath, "uncommitted " + token);
  const request = next();
  f.known(request.manifest);
  const upgraded = await upgrade(f.upgradeDeps, request);
  assert.ok(upgraded.ok);
  assert.deepEqual(await f.upgradeDeps.journal.read(), upgraded.upgrade);
  const removed = await uninstall(f.uninstallDeps, {
    manifests: [old, request.manifest],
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
  f.holdLock("someone-else");
  const before = f.snapshot();
  assert.deepEqual(await upgrade(f.upgradeDeps, next()), { ok: false, reason: "locked" });
  assert.deepEqual(
    await uninstall(f.uninstallDeps, { manifests: [], holder, dataChoice: { kind: "retain" } }),
    { ok: false, reason: "invalid-manifest" },
  );
  assert.deepEqual(await upgrade(f.upgradeDeps, { ...next(), manifest: { protocol: 2 } }), {
    ok: false,
    reason: "invalid-manifest",
  });
  assert.equal(f.snapshot(), before);
  assert.deepEqual(f.effects, []);
  f.holdLock(holder);
  f.interruptMigrationTo(3);
  await assert.rejects(upgrade(f.upgradeDeps, next()), /interrupted/);
  const other = await upgrade(f.upgradeDeps, next("1.2.0"));
  assert.ok(!other.ok);
  assert.deepEqual([other.reason, other.item], ["upgrade-in-progress", "1.1.0"]);
});
