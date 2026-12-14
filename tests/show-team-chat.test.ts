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

const at = (assignmentId: string, attemptId: string) => ({
  visitId: "R/9",
  assignmentId,
  attemptId,
});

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
    { kind: "verified", ...at("test-functional", "f1"), actualModel: a },
    {
      kind: "attempt",
      visitId: "R/9",
      assignmentId: "test-ux",
      attemptId: "u1",
      roleName: "UX",
      requestedModel: b,
    },
    {
      kind: "message",
      ...at("test-ux", "u1"),
      eventId: "m1",
      text: "Checking navigation",
      final: false,
    },
    {
      kind: "attempt",
      visitId: "R/9",
      assignmentId: "test-ux",
      attemptId: "u2",
      roleName: "UX",
      requestedModel: c,
    },
    { kind: "verified", ...at("test-ux", "u2"), actualModel: c },
    {
      kind: "message",
      ...at("test-ux", "u1"),
      eventId: "m2",
      text: "Late verdict from the old model",
      final: true,
    },
    {
      kind: "message",
      ...at("test-functional", "f1"),
      eventId: "m3",
      text: "Functional passed",
      final: true,
    },
    { kind: "message", ...at("test-ux", "u2"), eventId: "m4", text: "UX passed", final: true },
    {
      kind: "message",
      ...at("test-ux", "unknown"),
      eventId: "m5",
      text: "Unattributed",
      final: true,
    },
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

test("review: attempts stay scoped to their visit and assignment and replayed messages are shown once", () => {
  const events: ActivityEvent[] = [
    { kind: "attempt", ...at("test-functional", "a1"), roleName: "Functional", requestedModel: a },
    { kind: "attempt", ...at("test-ux", "a1"), roleName: "UX", requestedModel: b },
    {
      kind: "attempt",
      visitId: "R/12",
      assignmentId: "test-ux",
      attemptId: "a1",
      roleName: "UX",
      requestedModel: c,
    },
    { kind: "verified", ...at("test-ux", "a1"), actualModel: b },
    { kind: "message", ...at("test-ux", "a1"), eventId: "e1", text: "UX note", final: false },
    { kind: "message", ...at("test-ux", "a1"), eventId: "e1", text: "UX note", final: false },
    {
      kind: "message",
      ...at("test-functional", "a1"),
      eventId: "e1",
      text: "F note",
      final: false,
    },
  ];
  const chat = projectChat(events);
  assert.deepEqual(
    chat.map((s) => [s.visitId, s.assignmentId, s.attempts[0].actualModel, s.attempts[0].messages]),
    [
      ["R/9", "test-functional", "unknown", ["F note"]],
      ["R/9", "test-ux", b, ["UX note"]],
      ["R/12", "test-ux", "unknown", []],
    ],
  );
});

test("review: a foreign run, a pending closing event and a replacement question never misreport the card", () => {
  const foreign = reduceCard(openCard(eventOf(question)), {
    type: "question",
    question: { ...eventOf(question), runId: "OTHER", version: 9, open: false },
  });
  assert.deepEqual([foreign.closed, foreign.question.runId], [undefined, "R"]);

  const sent = submitCard(openCard(eventOf(question)), "t1", "approve");
  assert.ok(sent.answer);
  const closing = reduceCard(sent.card, {
    type: "question",
    question: { ...eventOf(question), version: 2, open: false },
  });
  assert.deepEqual([closing.closed, closing.pending?.requestId], [undefined, "t1"]);
  const refused = reduceCard(closing, {
    type: "reply",
    requestId: "t1",
    reply: { ok: false, reason: "stale" },
  });
  assert.equal(refused.closed, "answered-elsewhere");

  const edited = reduceCard(openCard(eventOf(question)), { type: "feedback", text: "Add SSO" });
  const replaced = reduceCard(edited, {
    type: "question",
    question: { ...eventOf(question), questionId: "q2", version: 2, digest: "sha256:new" },
  });
  assert.deepEqual([replaced.feedback, replaced.closed], ["Add SSO", undefined]);
  assert.equal(submitCard(replaced, "t2", "revise").answer, undefined);
  const reconfirmed = reduceCard(replaced, { type: "feedback", text: "Add SSO" });
  assert.equal(submitCard(reconfirmed, "t3", "revise").answer?.questionId, "q2");

  const pendingOld = submitCard(openCard(eventOf(question)), "t4", "approve");
  assert.ok(pendingOld.answer);
  const reply = answer(answerStore(question), ctx, pendingOld.answer, "t4approve");
  assert.equal(reply.ok, true);
  const moved = reduceCard(pendingOld.card, {
    type: "question",
    question: { ...eventOf(question), questionId: "q3", version: 3, digest: "sha256:q3" },
  });
  const late = reduceCard(moved, { type: "reply", requestId: "t4", reply });
  assert.deepEqual(
    [late.closed, late.pending, late.question.questionId],
    [undefined, undefined, "q3"],
  );
});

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
