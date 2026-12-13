import assert from "node:assert/strict";
import test from "node:test";
import {
  requestCorrection,
  type CorrectionRequest,
} from "../src/application/request-correction.ts";
import type { Gate, Round } from "../src/domain/progress.ts";
import { fullTeam } from "../src/adapters/template.ts";
import { correctionHistory } from "./support/correction-history.ts";

const limits = fullTeam.limits;
const aliases = {
  R1: "R1",
  R2: "R2",
  "D:functional/F1": "D:functional/F1",
  "ui/U4": "D:functional/F1",
  Q1: "Q1",
};

function round(roundId: string, sourceGate: Gate, canonicalIds: string[]): Round {
  return { roundId, sourceGate, head: "H" + roundId, canonicalIds };
}

function request(roundId: string, sourceGate: Gate, ids: string[]): CorrectionRequest {
  return { runId: "run", roundId, sourceGate, head: "H" + roundId, ids };
}

test("US1 one review batch with two required ids charges one round once and one attempt each", async () => {
  const h = correctionHistory(limits, [], aliases);
  const first = await requestCorrection(h.deps, "P1", request("1", "review", ["R1", "R2"]));
  const replay = await requestCorrection(h.deps, "P1", request("1", "review", ["R2", "R1"]));
  assert.ok(first.kind === "charged");
  assert.ok(replay.kind === "replay");
  assert.deepEqual(first.correction, replay.correction);
  assert.deepEqual(first.correction, {
    roundId: "1",
    sourceGate: "review",
    head: "H1",
    canonicalIds: ["R1", "R2"],
    reviewRounds: 1,
    qaRounds: 0,
    totalRounds: 1,
    attempts: { R1: 1, R2: 1 },
  });
  assert.equal(h.rows().rounds.length, 1);
  assert.deepEqual(h.rows().intents, [{ id: "correct:1", kind: "plan" }]);
});

test("a repeated round id with a different batch conflicts and unresolved or unverified progress holds", async () => {
  const h = correctionHistory(limits, [], aliases);
  await requestCorrection(h.deps, "P1", request("1", "review", ["R1"]));
  assert.deepEqual(await requestCorrection(h.deps, "P1", request("1", "review", ["R2"])), {
    kind: "conflict",
  });
  assert.deepEqual(await requestCorrection(h.deps, "P1", request("2", "qa", ["unknown"])), {
    kind: "held",
    unresolved: ["unknown"],
  });
  h.unverify("qa", "H3");
  assert.deepEqual(await requestCorrection(h.deps, "P1", request("3", "qa", ["Q1"])), {
    kind: "held",
    unresolved: [],
  });
  assert.deepEqual(await requestCorrection(h.deps, "P1", request("2", "qa", [])), {
    kind: "invalid",
  });
  assert.equal(h.rows().rounds.length, 1);
});

test("US2 a charged defect returning under an alias after restart pauses on its third attempt", async () => {
  for (const run of [1, 2]) {
    const h = correctionHistory(limits, [], aliases);
    await requestCorrection(h.deps, "P1", request("1", "qa", ["D:functional/F1"]));
    h.restartAfterNextCommit();
    await assert.rejects(
      requestCorrection(h.deps, "P1", request("2", "review", ["ui/U4"])),
      /restart/,
    );
    assert.equal(
      (await requestCorrection(h.deps, "P1", request("2", "review", ["ui/U4"]))).kind,
      "replay",
    );
    const before = h.rows();
    const third = await requestCorrection(h.deps, "P1", request("3", "qa", ["ui/U4", "Q1"]));
    assert.ok(third.kind === "paused", "run " + run);
    assert.deepEqual(third.pause.exhausted, {
      limit: "issue",
      used: 2,
      allowed: 2,
      issueId: "D:functional/F1",
    });
    assert.deepEqual(
      third.pause.history.map((r) => r.roundId),
      ["1", "2"],
    );
    const after = h.rows();
    assert.deepEqual(after.rounds, before.rounds);
    assert.deepEqual(after.intents, before.intents);
    assert.equal(after.pauses.length, 1);
  }
});

test("each limit is reached at its pinned boundary with no partial charge", async () => {
  const cases: [string, Round[], CorrectionRequest, string][] = [
    [
      "review 3/4",
      ["a", "b", "c"].map((id) => round(id, "review", [id])),
      request("x", "review", ["R1"]),
      "review",
    ],
    [
      "qa 3/4",
      ["a", "b", "c"].map((id) => round(id, "qa", [id])),
      request("x", "qa", ["R1"]),
      "qa",
    ],
    [
      "total 5/6",
      [
        ...["a", "b"].map((id) => round(id, "review", [id])),
        ...["c", "d", "e"].map((id) => round(id, "qa", [id])),
      ],
      request("x", "review", ["R1"]),
      "total",
    ],
    [
      "issue 2/3",
      [round("a", "review", ["R1"]), round("b", "qa", ["R1"])],
      request("x", "review", ["R2", "R1"]),
      "issue",
    ],
  ];
  for (const [name, seed, next, limit] of cases) {
    const h = correctionHistory(limits, seed, aliases);
    const result = await requestCorrection(h.deps, "P1", next);
    assert.ok(result.kind === "paused", name);
    assert.equal(result.pause.exhausted.limit, limit, name);
    assert.deepEqual(h.rows().rounds, seed, name);
    assert.deepEqual(h.rows().intents, [], name);
  }
});

test("US3 alternating review and QA rounds share the total and a refusal consumes nothing", async () => {
  for (const run of [1, 2]) {
    const seed = [
      round("r1", "review", ["R1"]),
      round("q1", "qa", ["Q1"]),
      round("r2", "review", ["R2"]),
      round("q2", "qa", ["Q2"]),
      round("r3", "review", ["R3"]),
    ];
    const h = correctionHistory(limits, seed, aliases);
    const before = h.rows();
    const result = await requestCorrection(h.deps, "P1", request("q3", "qa", ["Q1"]));
    assert.ok(result.kind === "paused", "run " + run);
    assert.deepEqual(result.pause.exhausted, { limit: "total", used: 5, allowed: 5 });
    const after = h.rows();
    assert.deepEqual(after.rounds, before.rounds);
    assert.deepEqual(after.intents, before.intents);
  }
});

test("another project sees no history and the pause holds identifiers and counts only", async () => {
  const h = correctionHistory(
    limits,
    [round("a", "review", ["R1"]), round("b", "qa", ["R1"])],
    aliases,
  );
  assert.deepEqual(await requestCorrection(h.deps, "P2", request("x", "qa", ["R1"])), {
    kind: "not-found",
  });
  const result = await requestCorrection(h.deps, "P1", request("x", "qa", ["R1"]));
  assert.ok(result.kind === "paused");
  assert.deepEqual(Object.keys(result.pause).sort(), ["exhausted", "history", "round", "roundId"]);
});

test("a committed round replays even after its head is unverified or an alias stops resolving", async () => {
  const h = correctionHistory(limits, [], aliases);
  const first = await requestCorrection(h.deps, "P1", request("1", "review", ["R1"]));
  assert.ok(first.kind === "charged");
  h.unverify("review", "H1");
  const replay = await requestCorrection(h.deps, "P1", request("1", "review", ["R1"]));
  assert.deepEqual(replay, { kind: "replay", correction: first.correction });
  const lost = await requestCorrection(h.deps, "P1", request("1", "review", ["gone"]));
  assert.deepEqual(lost, { kind: "replay", correction: first.correction });
  assert.deepEqual(await requestCorrection(h.deps, "P1", { ...request("1", "qa", ["gone"]) }), {
    kind: "conflict",
  });
  for (const ids of [["R2"], ["R1", "R2"], ["R2", "gone"]])
    assert.deepEqual(await requestCorrection(h.deps, "P1", request("1", "review", ids)), {
      kind: "conflict",
    });
  assert.equal(h.rows().rounds.length, 1);
  assert.equal(h.rows().intents.length, 1);
});

test("a redelivered exhausted round returns the recorded pause without writing another", async () => {
  const h = correctionHistory(limits, [], aliases);
  await requestCorrection(h.deps, "P1", request("1", "qa", ["D:functional/F1"]));
  await requestCorrection(h.deps, "P1", request("2", "review", ["ui/U4"]));
  const first = await requestCorrection(h.deps, "P1", request("3", "qa", ["ui/U4"]));
  const again = await requestCorrection(h.deps, "P1", request("3", "qa", ["ui/U4"]));
  assert.ok(first.kind === "paused");
  assert.deepEqual(again, first);
  assert.deepEqual(await requestCorrection(h.deps, "P1", request("3", "review", ["ui/U4"])), {
    kind: "conflict",
  });
  assert.equal(h.rows().pauses.length, 1);
  assert.equal(h.rows().rounds.length, 2);
});
