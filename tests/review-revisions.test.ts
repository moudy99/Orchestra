import assert from "node:assert/strict";
import test from "node:test";
import { fullTeam } from "../src/adapters/template.ts";
import { recordScores, type EvaluationRecord } from "../src/application/record-scores.ts";
import { requestCorrection } from "../src/application/request-correction.ts";
import { recordRound, requestTesting } from "../src/application/review-revision.ts";
import type { Finding, Recheck, ReviewRound } from "../src/domain/review-round.ts";
import { correctionHistory } from "./support/correction-history.ts";
import { reviewRoute } from "./support/review-route.ts";

const R1: Finding = { id: "R1", title: "Lost write", reproduction: "npm test -- lost-write" };
const R2: Finding = { id: "R2", title: "Naming", reproduction: "read src/a.ts" };

function round(
  roundId: string,
  head: string,
  findings: Finding[],
  rechecks: Recheck[] = [],
  priorAcceptedIds = rechecks.map((r) => r.id),
): ReviewRound {
  return {
    roundId,
    baseline: "H0",
    head,
    priorAcceptedIds,
    findings,
    rechecks,
    scoreArtifactId: roundId,
  };
}
const fixed = (id: string, head: string): Recheck => ({
  id,
  head,
  outcome: "fixed",
  evidence: "passes at " + head,
});

async function score(
  route: ReturnType<typeof reviewRoute>,
  reviewed: ReviewRound,
  values: Record<string, number>,
) {
  const records: EvaluationRecord[] = [];
  const proposal = recordScores(
    {
      review: () => ({
        reviewId: reviewed.roundId,
        head: reviewed.head,
        findingIds: reviewed.findings.map((f) => f.id),
        reportDigest: "sha256:" + "d".repeat(64),
      }),
      recorded: () => undefined,
      record: (record) => void records.push(record),
      fixAbove: fullTeam.reviewFixAbove,
    },
    "P1",
    "run",
    {
      reviewId: reviewed.roundId,
      head: reviewed.head,
      scores: Object.entries(values).map(([id, s]) => ({
        id,
        score: s,
        reason: "scored",
        evidence: "seen",
      })),
    },
  );
  const required = Object.fromEntries(
    (records[0]?.dispositions ?? []).map((d) => [d.id, d.required]),
  );
  route.score(reviewed.roundId, required);
  return proposal;
}

async function repairedOnH2() {
  const route = reviewRoute("H0", "H1");
  const ledger = correctionHistory(fullTeam.limits, [], { R1: "R1", R9: "R1" });
  const first = round("A", "H1", [R1, R2]);
  assert.equal((await recordRound(route.deps, "P1", "run", first)).kind, "recorded");
  const proposal = await score(route, first, { R1: 8, R2: 5 });
  assert.deepEqual(proposal, { kind: "correction", issueIds: ["R1"], advisoryIds: ["R2"] });
  const charged = await requestCorrection(ledger.deps, "P1", {
    runId: "run",
    roundId: "c1",
    sourceGate: "review",
    head: "H1",
    ids: ["R1"],
  });
  assert.equal(charged.kind, "charged");
  assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H1"), {
    kind: "held",
    reason: "open-issues",
    ids: ["R1"],
  });
  route.commit("H2");
  return { route, ledger };
}

test("US7 one correction targets R1, R2 stays advisory and a fresh H2 review rechecks R1 before testing", async () => {
  const { route } = await repairedOnH2();
  assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H2"), {
    kind: "held",
    reason: "missing-recheck",
    ids: ["R1"],
  });
  const second = round("B", "H2", [], [fixed("R1", "H2")]);
  assert.equal((await recordRound(route.deps, "P1", "run", second)).kind, "recorded");
  await score(route, second, {});
  assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H1"), {
    kind: "held",
    reason: "stale-head",
    ids: [],
  });
  assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H2"), {
    kind: "admitted",
    head: "H2",
  });
  assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H2"), {
    kind: "replay",
    head: "H2",
  });
  assert.deepEqual(
    route.rows().intents.map((i) => i.id),
    ["score:A", "score:B", "test:H2"],
  );
});

test("US8 an omitted recheck or a replayed H1 clearance starts no test group and names R1", async () => {
  for (let repeat = 0; repeat < 2; repeat++) {
    const { route } = await repairedOnH2();
    const omitted = round("B", "H2", [], [], ["R1"]);
    assert.deepEqual(await recordRound(route.deps, "P1", "run", omitted), {
      kind: "refused",
      reason: "missing-recheck",
      ids: ["R1"],
    });
    const replayed = round("B", "H2", [], [fixed("R1", "H1")]);
    assert.deepEqual(await recordRound(route.deps, "P1", "run", replayed), {
      kind: "refused",
      reason: "foreign-recheck",
      ids: ["R1"],
    });
    const silent = round("B", "H2", [], [], []);
    assert.deepEqual(await recordRound(route.deps, "P1", "run", silent), {
      kind: "refused",
      reason: "prior-mismatch",
      ids: ["R1"],
    });
    const wrongBase = { ...round("B", "H2", [], [fixed("R1", "H2")]), baseline: "H1" };
    assert.deepEqual(await recordRound(route.deps, "P1", "run", wrongBase), {
      kind: "refused",
      reason: "wrong-baseline",
      ids: [],
    });
    assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H2"), {
      kind: "held",
      reason: "missing-recheck",
      ids: ["R1"],
    });
    assert.ok(!route.rows().intents.some((i) => i.kind === "test"));
    assert.equal(route.rows().rounds.length, 1);
  }
});

test("US8 a replay after a restart repeats the outcome without new effects", async () => {
  const { route, ledger } = await repairedOnH2();
  const second = round("B", "H2", [], [fixed("R1", "H2")]);
  route.restartAfterNextCommit();
  await assert.rejects(recordRound(route.deps, "P1", "run", second));
  const before = { rows: route.rows(), corrections: ledger.rows() };
  const replay = await recordRound(route.deps, "P1", "run", second);
  assert.equal(replay.kind, "replay");
  assert.deepEqual({ rows: route.rows(), corrections: ledger.rows() }, before);
  assert.deepEqual(await recordRound(route.deps, "P1", "run", { ...second, findings: [R2] }), {
    kind: "conflict",
  });
  assert.equal(before.corrections.rounds.length, 1);
  assert.deepEqual(before.rows.intents.at(-1), { id: "score:B", kind: "score" });
});

test("US9 a renamed reintroduction of R1 keeps its identity and attempts and holds testing", async () => {
  for (let repeat = 0; repeat < 2; repeat++) {
    const { route, ledger } = await repairedOnH2();
    const second = round("B", "H2", [], [fixed("R1", "H2")]);
    await recordRound(route.deps, "P1", "run", second);
    await score(route, second, {});
    route.commit("H3");
    const renamed: Finding = {
      id: "R9",
      title: "Write lost on retry",
      reproduction: R1.reproduction,
    };
    const third = round("C", "H3", [renamed]);
    const recorded = await recordRound(route.deps, "P1", "run", third);
    assert.equal(recorded.kind, "recorded");
    if (recorded.kind !== "recorded") return;
    assert.deepEqual(recorded.recorded.checked.findings, [
      { ...renamed, canonicalId: "R1", reopened: true },
    ]);
    await score(route, third, { R9: 7 });
    assert.deepEqual(await requestTesting(route.deps, "P1", "run", "H3"), {
      kind: "held",
      reason: "open-issues",
      ids: ["R1"],
    });
    const again = await requestCorrection(ledger.deps, "P1", {
      runId: "run",
      roundId: "c2",
      sourceGate: "review",
      head: "H3",
      ids: ["R9"],
    });
    assert.ok(again.kind === "charged");
    assert.deepEqual(again.correction.attempts, { R1: 2 });
    assert.equal(route.rows().rounds[0]?.round.findings[0]?.reproduction, R1.reproduction);
    assert.ok(!route.rows().intents.some((i) => i.id === "test:H3"));
  }
});

test("T024 repeated and reopened review observations agree and stay redacted", async () => {
  const outcomes: string[] = [];
  for (let repeat = 0; repeat < 2; repeat++) {
    const { route } = await repairedOnH2();
    const second = round("B", "H2", [], [fixed("R1", "H2")]);
    const recorded = await recordRound(route.deps, "P1", "run", second);
    await score(route, second, {});
    const admitted = await requestTesting(route.deps, "P1", "run", "H2");
    const reopened = route
      .rows()
      .rounds.map((r) => [r.round.roundId, r.round.head, r.checked.fixed]);
    assert.deepEqual(reopened, [
      ["A", "H1", []],
      ["B", "H2", ["R1"]],
    ]);
    assert.deepEqual(Object.keys(route.rows().rounds[1] ?? {}).sort(), ["checked", "round"]);
    assert.ok(!JSON.stringify(route.rows()).includes("token"));
    outcomes.push(JSON.stringify([recorded, admitted, reopened]));
  }
  assert.equal(outcomes[0], outcomes[1]);
});
