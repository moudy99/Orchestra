import assert from "node:assert/strict";
import test from "node:test";
import { answer, readAnswer } from "../src/application/answer.ts";
import { projectChat, type ActivityEvent } from "../src/application/team-chat.ts";
import type { Question } from "../src/domain/approval.ts";
import {
  openCard,
  reduceCard,
  submitCard,
  type Card,
  type QuestionEvent,
} from "../src/presentation/run/question-card.ts";
import { answerStore } from "./support/answer-store.ts";

const ctx = { projectId: "P", actorId: "owner" };
const a = { instanceId: "local-a", model: "large" };
const b = { instanceId: "local-b", model: "medium" };
const c = { instanceId: "local-c", model: "small" };
const question: Question = {
  id: "q1",
  projectId: "P",
  runId: "R",
  ownerId: "owner",
  version: 1,
  digest: "sha256:draft",
  open: true,
  unresolved: 0,
};

function eventOf(q: Question): QuestionEvent {
  return { runId: q.runId, questionId: q.id, version: q.version, digest: q.digest, open: q.open };
}

function chatEvents(): ActivityEvent[] {
  return [
    {
      kind: "attempt",
      visitId: "R/9",
      assignmentId: "test-functional",
      attemptId: "f1",
      roleName: "Functional",
      requestedModel: a,
    },
    { kind: "verified", attemptId: "f1", actualModel: a },
    {
      kind: "attempt",
      visitId: "R/9",
      assignmentId: "test-ux",
      attemptId: "u1",
      roleName: "UX",
      requestedModel: b,
    },
    { kind: "message", attemptId: "u1", text: "Checking navigation", final: false },
    {
      kind: "attempt",
      visitId: "R/9",
      assignmentId: "test-ux",
      attemptId: "u2",
      roleName: "UX",
      requestedModel: c,
    },
    { kind: "verified", attemptId: "u2", actualModel: c },
    { kind: "message", attemptId: "u1", text: "Late verdict from the old model", final: true },
    { kind: "message", attemptId: "f1", text: "Functional passed", final: true },
    { kind: "message", attemptId: "u2", text: "UX passed", final: true },
    { kind: "message", attemptId: "unknown", text: "Unattributed", final: true },
  ];
}

function answered(
  store: ReturnType<typeof answerStore>,
  card: Card,
  requestId: string,
  choice: "approve" | "revise",
) {
  const submitted = submitCard(card, requestId, choice);
  if (!submitted.answer) return { card: submitted.card, sent: false };
  const reply = answer(store, ctx, submitted.answer, requestId + choice);
  return { card: reduceCard(submitted.card, { type: "reply", requestId, reply }), sent: true };
}

test("US1: a late message from a replaced model keeps the current attempt and each tester's history", () => {
  const chat = projectChat(chatEvents());
  assert.deepEqual(
    chat.map((s) => [s.roleName, s.current]),
    [
      ["Functional", "f1"],
      ["UX", "u2"],
    ],
  );
  const [functional, ux] = chat;
  assert.deepEqual(functional.attempts[0].finalResponse, "Functional passed");
  assert.deepEqual(
    ux.attempts.map((x) => [
      x.attemptId,
      x.requestedModel,
      x.actualModel,
      x.messages,
      x.finalResponse,
    ]),
    [
      ["u1", b, "unknown", ["Checking navigation"], "Late verdict from the old model"],
      ["u2", c, c, [], "UX passed"],
    ],
  );
  assert.ok(!JSON.stringify(chat).includes("Unattributed"));
});

for (const round of [1, 2]) {
  test(
    "US2 round " +
      round +
      ": an answer from another tab closes the old card without a second answer",
    () => {
      const store = answerStore(question);
      const old = [
        { type: "feedback", text: "Please add SSO" },
        { type: "scroll", top: 420 },
      ] as const;
      const mine = old.reduce(reduceCard, openCard(eventOf(question)));
      const other = answered(store, openCard(eventOf(question)), "tab-2", "approve");
      assert.deepEqual([other.sent, other.card.closed], [true, "answered"]);
      const before = store.snapshot();

      const stale = answered(store, mine, "tab-1", "revise");
      assert.deepEqual(
        [stale.card.closed, stale.card.feedback, stale.card.scrollTop, stale.card.pending],
        ["answered-elsewhere", "Please add SSO", 420, undefined],
      );
      const again = answered(store, stale.card, "tab-1b", "revise");
      assert.equal(again.sent, false);

      const reconnected = reduceCard(mine, {
        type: "question",
        question: eventOf(store.snapshot().question),
      });
      assert.deepEqual(
        [reconnected.closed, reconnected.feedback, reconnected.scrollTop],
        ["answered-elsewhere", "Please add SSO", 420],
      );
      assert.equal(answered(store, reconnected, "tab-1c", "revise").sent, false);
      const after = store.snapshot();
      assert.deepEqual([after.receipts.length, after.intents.length], [1, 1]);
      assert.deepEqual(after.receipts, before.receipts);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test(
    "US3 " + round + ": answering in Workflow closes Chat and a delayed event never reopens it",
    () => {
      const store = answerStore(question);
      const offline = reduceCard(openCard(eventOf(question)), { type: "scroll", top: 300 });
      const workflow = answered(store, openCard(eventOf(question)), "workflow", "approve");
      assert.equal(workflow.card.closed, "answered");
      const closing = eventOf(store.snapshot().question);
      for (const order of [
        [closing, eventOf(question)],
        [eventOf(question), closing, eventOf(question)],
      ]) {
        const chat = order.reduce(
          (card, q) => reduceCard(card, { type: "question", question: q }),
          offline,
        );
        assert.deepEqual(
          [chat.closed, chat.question.open, chat.scrollTop],
          ["answered-elsewhere", false, 300],
        );
        assert.equal(submitCard(chat, "chat", "approve").answer, undefined);
      }
      assert.equal(store.snapshot().receipts.length, 1);
    },
  );
}

test("SC-010: answers and chat reopen with the same subject and stay in their project", () => {
  const store = answerStore(question);
  const done = answered(store, openCard(eventOf(question)), "r1", "approve");
  const reopened = readAnswer(store, ctx, "r1");
  assert.deepEqual(
    [reopened?.answer.questionId, reopened?.reply.ok, done.card.closed],
    ["q1", true, "answered"],
  );
  assert.equal(readAnswer(store, { projectId: "Q", actorId: "owner" }, "r1"), undefined);
  const refused = answered(
    answerStore(question),
    openCard({ ...eventOf(question), version: 0 }),
    "r2",
    "approve",
  );
  assert.deepEqual(refused.card.closed, "answered-elsewhere");
  assert.deepEqual(projectChat(chatEvents()), projectChat(chatEvents()));
});
