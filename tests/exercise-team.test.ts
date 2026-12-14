import assert from "node:assert/strict";
import test from "node:test";
import { fullTeam } from "../src/adapters/template.ts";
import { settleVisit, type FullTeamDeps } from "../src/application/full-team.ts";
import { joinTests } from "../src/application/join-tests.ts";
import { requestCorrection } from "../src/application/request-correction.ts";
import { recordRound } from "../src/application/review-revision.ts";
import { openVisit, recordHead, startJourney } from "../src/application/test-revision.ts";
import type { Disposition } from "../src/domain/defect-decisions.ts";
import type { Observation } from "../src/domain/issues.ts";
import type { Finding, ReviewRound } from "../src/domain/review-round.ts";
import { correctionHistory } from "./support/correction-history.ts";
import { renameJourney } from "./support/rename-journey.ts";

const R1: Finding = { id: "R1", title: "Lost write", reproduction: "npm test -- lost-write" };
const bug = (sourceId: string, localId = "B1", reproduction = "npm test -- save"): Observation => ({
  sourceId,
  localId,
  criterionId: "C1",
  behavior: localId === "B1" ? "save fails" : "baseline slow",
  reproduction,
  title: "Report " + localId,
});
const decide = (canonicalId: string, decision: "valid" | "invalid"): Disposition => ({
  canonicalId,
  decision,
  rationale: decision === "valid" ? "reproduced at head" : "present before H0",
  evidence: "log " + canonicalId,
});

function round(
  roundId: string,
  head: string,
  findings: Finding[],
  fixedIds: string[] = [],
): ReviewRound {
  const rechecks = fixedIds.map((id) => ({
    id,
    head,
    outcome: "fixed" as const,
    evidence: "passes",
  }));
  return {
    roundId,
    baseline: "H0",
    head,
    priorAcceptedIds: fixedIds,
    findings,
    rechecks,
    scoreArtifactId: roundId,
  };
}

async function setup(members: string[]) {
  const journey = renameJourney();
  const ledger = correctionHistory(fullTeam.limits, [], { R1: "R1", "D:T1/B1": "D:T1/B1" });
  const deps: FullTeamDeps = {
    journeys: journey.journeys,
    defects: journey.defects,
    corrections: ledger.deps,
  };
  assert.ok(
    await startJourney(journey.journeys, "P1", {
      runId: "run",
      snapshotId: "S1",
      members,
      head: "H1",
    }),
  );
  assert.equal(
    (await recordRound(journey.reviews, "P1", "run", round("A", "H1", [R1]))).kind,
    "recorded",
  );
  journey.score("A", { R1: true });
  const review = await requestCorrection(ledger.deps, "P1", {
    runId: "run",
    roundId: "c1",
    sourceGate: "review",
    head: "H1",
    ids: ["R1"],
  });
  assert.equal(review.kind, "charged");
  assert.ok(await recordHead(journey.journeys, "P1", "run", "H2"));
  assert.equal(
    (await recordRound(journey.reviews, "P1", "run", round("B", "H2", [], ["R1"]))).kind,
    "recorded",
  );
  journey.score("B", {});
  const visit = (visitId: string) =>
    openVisit({ journeys: journey.journeys, reviews: journey.reviews }, "P1", "run", visitId);
  const report = (groupId: string, member: string, head: string, outcome: "bugs" | "passed") =>
    joinTests(journey.groups, "P1", groupId, {
      assignmentId: member,
      attemptId: groupId.slice(4) + ":" + member,
      reportDigest: "sha256:" + member + groupId,
      outcome,
      head,
    });
  return { journey, ledger, deps, visit, report };
}

async function journeyTo(members: string[]) {
  const s = await setup(members);
  const first = await s.visit("v1");
  assert.equal(first.kind, "opened");
  for (const member of members) await s.report("run:v1", member, "H2", "bugs");
  const seen =
    members.length === 3 ? [bug("T1"), bug("T2"), bug("T3", "B2", "time npm test")] : [bug("T1")];
  s.journey.observe("run:v1", seen);
  const links = members.length === 3 ? [["T1/B1", "T2/B1"]] : [];
  const dispositions =
    members.length === 3
      ? [decide("D:T1/B1", "valid"), decide("D:T3/B2", "invalid")]
      : [decide("D:T1/B1", "valid")];
  const settled = await settleVisit(s.deps, "P1", "run", "run:v1", { links, dispositions });
  assert.deepEqual(settled, {
    kind: "correct",
    head: "H2",
    canonicalIds: ["D:T1/B1"],
    replay: false,
  });
  assert.deepEqual(await s.visit("v2"), { kind: "held", reason: "stale-head", ids: ["H2"] });
  return s;
}

async function reportH3(s: Awaited<ReturnType<typeof setup>>, members: string[]) {
  assert.ok(await recordHead(s.journey.journeys, "P1", "run", "H3"));
  assert.deepEqual(await s.visit("v2"), { kind: "held", reason: "unreviewed", ids: [] });
  assert.equal(
    (await recordRound(s.journey.reviews, "P1", "run", round("C", "H3", []))).kind,
    "recorded",
  );
  s.journey.score("C", {});
  const second = await s.visit("v2");
  assert.equal(second.kind, "opened");
  for (const member of members) await s.report("run:v2", member, "H3", "passed");
}

async function finish(s: Awaited<ReturnType<typeof setup>>, members: string[]) {
  await reportH3(s, members);
  return settleVisit(s.deps, "P1", "run", "run:v2", { links: [], dispositions: [] });
}

function trace(s: Awaited<ReturnType<typeof setup>>) {
  const rows = s.journey.rows();
  return {
    commits: rows.journey?.commitChain,
    members: Object.values(rows.groups).map((g) => [g.reviewedHead, g.requiredAssignments.length]),
    corrections: s.ledger.rows().rounds.map((r) => r.sourceGate + ":" + r.canonicalIds.join(",")),
    finalize: rows.intents.filter((i) => i.kind === "finalize").map((i) => i.id),
  };
}

test("US1 one QA correction produces H3, a fresh review and three new reports before finalization", async () => {
  const s = await journeyTo(["T1", "T2", "T3"]);
  assert.deepEqual(await finish(s, ["T1", "T2", "T3"]), {
    kind: "finalize",
    head: "H3",
    replay: false,
  });
  assert.deepEqual(trace(s), {
    commits: ["H1", "H2", "H3"],
    members: [
      ["H2", 3],
      ["H3", 3],
    ],
    corrections: ["review:R1", "qa:D:T1/B1"],
    finalize: ["finalize:H3"],
  });
  assert.equal(
    s.journey.rows().defects["run:v1"]?.find((d) => d.canonicalId === "D:T3/B2")?.decision,
    "invalid",
  );
});

test("US2 a missing tester, an old H2 result or uncertain Staff never reaches terminal success", async () => {
  for (let repeat = 0; repeat < 2; repeat++) {
    const missing = await setup(["T1", "T2", "T3"]);
    await missing.visit("v1");
    await missing.report("run:v1", "T1", "H2", "passed");
    await missing.report("run:v1", "T2", "H2", "passed");
    const stale = await missing.report("run:v1", "T3", "H1", "passed");
    assert.deepEqual(stale, { kind: "refused", reason: "stale-head" });
    assert.deepEqual(
      await settleVisit(missing.deps, "P1", "run", "run:v1", { links: [], dispositions: [] }),
      { kind: "held", reason: "missing-reports", ids: ["T3"] },
    );

    const uncertain = await setup(["T1", "T2", "T3"]);
    await uncertain.visit("v1");
    for (const member of ["T1", "T2", "T3"]) await uncertain.report("run:v1", member, "H2", "bugs");
    uncertain.journey.observe("run:v1", [bug("T1"), bug("T2"), bug("T3", "B2", "time npm test")]);
    const held = await settleVisit(uncertain.deps, "P1", "run", "run:v1", {
      links: [["T1/B1", "T2/B1"]],
      dispositions: [decide("D:T1/B1", "valid")],
    });
    assert.deepEqual(held, { kind: "held", reason: "unresolved", ids: ["D:T3/B2"] });
    for (const s of [missing, uncertain]) {
      assert.deepEqual(trace(s).finalize, []);
      assert.deepEqual(trace(s).corrections, ["review:R1"]);
    }
  }
});

test("US3 one selected tester completes the join and a three-tester run keeps its members", async () => {
  const traces = [];
  for (const members of [["T1"], ["T1", "T2", "T3"]]) {
    for (let repeat = 0; repeat < 2; repeat++) {
      const s = await journeyTo(members);
      const changed = await startJourney(s.journey.journeys, "P1", {
        runId: "run",
        snapshotId: "S1",
        members: ["T9"],
        head: "H1",
      });
      assert.deepEqual(changed?.members, members);
      assert.equal(
        await startJourney(s.journey.journeys, "P1", {
          runId: "run",
          snapshotId: "S2",
          members: ["T9"],
          head: "H1",
        }),
        undefined,
      );
      assert.equal((await finish(s, members)).kind, "finalize");
      traces.push(trace(s));
    }
  }
  assert.deepEqual(traces[0], traces[1]);
  assert.deepEqual(traces[2], traces[3]);
  assert.deepEqual(traces[0]?.members, [
    ["H2", 1],
    ["H3", 1],
  ]);
  assert.deepEqual(traces[2]?.members, [
    ["H2", 3],
    ["H3", 3],
  ]);
  for (const t of traces) {
    assert.deepEqual(t.commits, ["H1", "H2", "H3"]);
    assert.equal(t.corrections.length, 2);
    assert.deepEqual(t.finalize, ["finalize:H3"]);
  }
});

test("US2 a restart after settling replays the same correction and finalization once", async () => {
  const s = await journeyTo(["T1", "T2", "T3"]);
  const before = { rows: s.journey.rows(), corrections: s.ledger.rows() };
  const replayed = await settleVisit(s.deps, "P1", "run", "run:v1", {
    links: [["T1/B1", "T2/B1"]],
    dispositions: [decide("D:T1/B1", "valid"), decide("D:T3/B2", "invalid")],
  });
  assert.deepEqual(replayed, {
    kind: "correct",
    head: "H2",
    canonicalIds: ["D:T1/B1"],
    replay: true,
  });
  assert.deepEqual({ rows: s.journey.rows(), corrections: s.ledger.rows() }, before);
  await reportH3(s, ["T1", "T2", "T3"]);
  s.journey.restartAfterCommit();
  const settle = () => settleVisit(s.deps, "P1", "run", "run:v2", { links: [], dispositions: [] });
  await assert.rejects(settle());
  assert.equal(s.journey.rows().journey?.finalRequest, null);
  s.journey.restartAfterCommit((committed) => committed.journey?.finalRequest === "H3");
  await assert.rejects(settle());
  assert.equal(s.journey.rows().journey?.finalRequest, "H3");
  assert.deepEqual(await settle(), { kind: "finalize", head: "H3", replay: true });
  assert.deepEqual(await settle(), { kind: "finalize", head: "H3", replay: true });
  assert.deepEqual(trace(s).finalize, ["finalize:H3"]);
});

test("US2 a finalized run accepts no new head and opens no new visit", async () => {
  const s = await journeyTo(["T1"]);
  await reportH3(s, ["T1"]);
  const settled = await settleVisit(s.deps, "P1", "run", "run:v2", { links: [], dispositions: [] });
  assert.deepEqual(settled, { kind: "finalize", head: "H3", replay: false });
  const before = s.journey.rows();
  assert.equal(await recordHead(s.journey.journeys, "P1", "run", "H4"), false);
  assert.deepEqual(await s.visit("v3"), { kind: "held", reason: "stale-head", ids: ["H3"] });
  assert.deepEqual(s.journey.rows(), before);
});

test("US2 a commit landing during admission holds the visit as stale without opening a group", async () => {
  const s = await setup(["T1"]);
  const reviews = {
    transact: async <T>(work: Parameters<typeof s.journey.reviews.transact<T>>[0]) => {
      const result = await s.journey.reviews.transact(work);
      assert.ok(await recordHead(s.journey.journeys, "P1", "run", "H3"));
      return result;
    },
  };
  const visit = await openVisit({ journeys: s.journey.journeys, reviews }, "P1", "run", "v1");
  assert.deepEqual(visit, { kind: "held", reason: "stale-head", ids: ["H2"] });
  assert.deepEqual(s.journey.rows().groups, {});
  assert.deepEqual(s.journey.rows().journey?.groupIds, []);
  assert.ok(!s.journey.rows().intents.some((i) => i.id.startsWith("dispatch:")));
});
