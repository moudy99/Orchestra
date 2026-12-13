import assert from "node:assert/strict";
import test from "node:test";
import { answerScope, readAnswer } from "../src/answer.ts";
import { answerStore } from "./support/answer-store.ts";

const owner = { projectId: "P", actorId: "U" };
const question = {
  id: "Q2",
  runId: "R",
  projectId: "P",
  ownerId: "U",
  version: 8,
  digest: "sha256:" + "a".repeat(64),
  open: true,
  unresolved: 0,
};
const approve = {
  requestId: "K",
  runId: "R",
  questionId: "Q2",
  expectedVersion: 8,
  draftDigest: question.digest,
  choice: "approve",
};
const revise = { ...approve, choice: "revise", feedback: "  Include collisions  " };
const command = (payload: unknown) => ({ protocol: 1, type: "answer", payload });

test("a lost approval response replays one receipt before testing the new version", () => {
  const store = answerStore(question);
  const reply = answerScope(store, owner, command(approve));
  assert.deepEqual(reply, { ok: true, next: "plan", operationKey: "R/Q2/plan" });
  assert.deepEqual(answerScope(store, owner, command({ ...approve })), reply);
  assert.deepEqual(answerScope(store, owner, command(revise)), {
    ok: false,
    reason: "key-conflict",
  });
  const state = store.snapshot();
  assert.equal(state.question.open, false);
  assert.equal(state.question.version, 9);
  assert.equal(state.approvedDigest, question.digest);
  assert.equal(state.receipts.length, 1);
  assert.equal(state.events.length, 1);
  assert.deepEqual(state.intents, [reply]);
  const reopened = answerStore(question, state);
  assert.deepEqual(readAnswer(reopened, owner, "K"), { answer: approve, reply });
  assert.deepEqual(answerScope(reopened, owner, command(approve)), reply);
  assert.deepEqual(reopened.snapshot(), state);
});

test("only strict, versioned user answers enter the decision", () => {
  const store = answerStore(question);
  const before = store.snapshot();
  for (const input of [
    null,
    { ...command(approve), protocol: 2 },
    { ...command(approve), actorId: "U" },
    { ...command(approve), type: "report" },
    ...[
      { actorId: "U" },
      { permissions: ["write"] },
      { next: "plan" },
      { choice: "yes" },
      { expectedVersion: -1 },
      { expectedVersion: 2 ** 53 },
      { requestId: "" },
      { runId: "../outside" },
      { draftDigest: "D2" },
      { feedback: "secret" },
    ].map((change) => command({ ...approve, ...change })),
  ]) {
    assert.deepEqual(answerScope(store, owner, input), { ok: false, reason: "invalid-input" });
  }
  assert.deepEqual(store.snapshot(), before);
});

test("a foreign actor or project cannot claim or read another owner's decision", () => {
  const store = answerStore(question);
  for (const ctx of [
    { ...owner, actorId: "attacker" },
    { ...owner, projectId: "other" },
  ]) {
    assert.deepEqual(answerScope(store, ctx, command(approve)), { ok: false, reason: "denied" });
  }
  assert.equal(answerScope(store, owner, command(approve)).ok, true);
  for (const ctx of [
    { ...owner, actorId: "attacker" },
    { ...owner, projectId: "other" },
  ]) {
    assert.equal(readAnswer(store, ctx, "K"), undefined);
    assert.deepEqual(answerScope(store, ctx, command(approve)), { ok: false, reason: "denied" });
  }
});

test("stale answers leave the question available for revision", () => {
  const store = answerStore(question);
  const before = store.snapshot();
  for (const change of [
    { questionId: "Q1" },
    { expectedVersion: 7 },
    { draftDigest: "sha256:" + "b".repeat(64) },
  ]) {
    for (let i = 0; i < 2; i++)
      assert.deepEqual(answerScope(store, owner, command({ ...approve, ...change })), {
        ok: false,
        reason: "stale",
      });
  }
  assert.deepEqual(store.snapshot(), before);
  assert.equal(answerScope(store, owner, command(revise)).ok, true);
  assert.deepEqual(
    answerScope(answerStore({ ...question, open: false }), owner, command(approve)),
    { ok: false, reason: "stale" },
  );
  assert.deepEqual(
    answerScope(store, owner, command({ ...approve, runId: "other", requestId: "B" })),
    { ok: false, reason: "denied" },
  );
});

test("unresolved items block approval but permit one interview with meaningful feedback", () => {
  const store = answerStore({ ...question, unresolved: 1 });
  const before = store.snapshot();
  for (const payload of [
    approve,
    { ...revise, feedback: "  " },
    { ...revise, feedback: undefined },
  ]) {
    assert.deepEqual(answerScope(store, owner, command(payload)), {
      ok: false,
      reason: "incomplete",
    });
  }
  assert.deepEqual(store.snapshot(), before);
  const reply = answerScope(store, owner, command(revise));
  assert.deepEqual(reply, { ok: true, next: "interview", operationKey: "R/Q2/interview" });
  assert.deepEqual(
    answerScope(store, owner, command({ ...revise, feedback: "Include collisions" })),
    reply,
  );
  assert.deepEqual(answerScope(store, owner, command({ ...revise, feedback: "Other" })), {
    ok: false,
    reason: "key-conflict",
  });
  assert.equal(store.snapshot().approvedDigest, undefined);
  assert.equal(store.snapshot().events[0].answer.feedback, "Include collisions");
  assert.deepEqual(store.snapshot().intents, [reply]);
  assert.equal(store.snapshot().question.open, false);
});

test("competing tabs have one winner in either serialization order", () => {
  for (const [first, second] of [
    [approve, revise],
    [revise, approve],
  ]) {
    const store = answerStore(question);
    const winner = answerScope(store, owner, command(first));
    assert.equal(winner.ok, true);
    assert.deepEqual(answerScope(store, owner, command({ ...second, requestId: "loser" })), {
      ok: false,
      reason: "stale",
    });
    assert.deepEqual(store.snapshot().intents, [winner]);
    assert.equal(store.snapshot().events.length, 1);
  }
});

test("failure after reserving an intent rolls back the whole decision", () => {
  const store = answerStore(question);
  const before = store.snapshot();
  store.failNextCommit();
  assert.throws(() => answerScope(store, owner, command(approve)), /interrupted/);
  assert.deepEqual(store.snapshot(), before);
  assert.equal(answerScope(store, owner, command(approve)).ok, true);
  assert.equal(store.snapshot().intents.length, 1);
});
