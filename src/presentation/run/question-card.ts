import type { Answer, Reply } from "../../domain/approval.ts";

export type QuestionEvent = Readonly<{
  runId: string;
  questionId: string;
  version: number;
  digest: string;
  open: boolean;
}>;
export type Card = Readonly<{
  question: QuestionEvent;
  feedback: string;
  feedbackFor?: string;
  scrollTop: number;
  pending?: Readonly<{ requestId: string; questionId: string }>;
  closed?: "answered" | "answered-elsewhere";
}>;
export type CardEvent =
  | Readonly<{ type: "question"; question: QuestionEvent }>
  | Readonly<{ type: "feedback"; text: string }>
  | Readonly<{ type: "scroll"; top: number }>
  | Readonly<{ type: "reply"; requestId: string; reply: Reply }>;

export function openCard(question: QuestionEvent): Card {
  return {
    question,
    feedback: "",
    scrollTop: 0,
    ...(question.open ? {} : { closed: "answered-elsewhere" }),
  };
}

function newer(card: Card, question: QuestionEvent) {
  if (question.runId !== card.question.runId) return false;
  if (question.version !== card.question.version) return question.version > card.question.version;
  return question.questionId === card.question.questionId && card.question.open && !question.open;
}

function onQuestion(card: Card, question: QuestionEvent): Card {
  if (!newer(card, question)) return card;
  if (question.open) {
    const { closed, ...rest } = card;
    return question.questionId === card.question.questionId
      ? { ...card, question }
      : { ...rest, question };
  }
  if (card.pending) return { ...card, question };
  return { ...card, question, closed: card.closed ?? "answered-elsewhere" };
}

function onReply(card: Card, requestId: string, reply: Reply): Card {
  if (card.pending?.requestId !== requestId) return card;
  const { pending, ...rest } = card;
  if (pending.questionId !== card.question.questionId) return rest;
  const closedQuestion = { ...card.question, open: false };
  if (reply.ok) return { ...rest, question: closedQuestion, closed: "answered" };
  if (reply.reason === "stale")
    return { ...rest, question: closedQuestion, closed: "answered-elsewhere" };
  return rest;
}

export function reduceCard(card: Card, event: CardEvent): Card {
  switch (event.type) {
    case "question":
      return onQuestion(card, event.question);
    case "feedback":
      return { ...card, feedback: event.text, feedbackFor: card.question.digest };
    case "scroll":
      return { ...card, scrollTop: event.top };
    case "reply":
      return onReply(card, event.requestId, event.reply);
  }
}

export function submitCard(
  card: Card,
  requestId: string,
  choice: Answer["choice"],
): Readonly<{ card: Card; answer?: Answer }> {
  if (card.closed || card.pending || !card.question.open) return { card };
  const { runId, questionId, version, digest } = card.question;
  if (choice === "revise" && card.feedbackFor !== digest) return { card };
  const answer: Answer = {
    requestId,
    runId,
    questionId,
    expectedVersion: version,
    draftDigest: digest,
    choice,
    ...(choice === "revise" ? { feedback: card.feedback } : {}),
  };
  return { card: { ...card, pending: { requestId, questionId } }, answer };
}
