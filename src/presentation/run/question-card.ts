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
  scrollTop: number;
  pending?: string;
  closed?: "answered" | "answered-elsewhere";
}>;
export type CardEvent =
  | Readonly<{ type: "question"; question: QuestionEvent }>
  | Readonly<{ type: "feedback"; text: string }>
  | Readonly<{ type: "scroll"; top: number }>
  | Readonly<{ type: "reply"; requestId: string; reply: Reply }>;

export function openCard(question: QuestionEvent): Card {
  return { question, feedback: "", scrollTop: 0, ...(question.open ? {} : { closed: "answered" }) };
}

function newer(card: Card, question: QuestionEvent) {
  if (question.questionId !== card.question.questionId)
    return question.version > card.question.version;
  if (question.version !== card.question.version) return question.version > card.question.version;
  return card.question.open && !question.open;
}

function onQuestion(card: Card, question: QuestionEvent): Card {
  if (!newer(card, question)) return card;
  if (question.questionId !== card.question.questionId)
    return { ...openCard(question), scrollTop: card.scrollTop };
  if (question.open) return { ...card, question };
  const { pending, ...rest } = card;
  return {
    ...rest,
    question,
    closed: card.closed ?? (pending ? "answered" : "answered-elsewhere"),
  };
}

function onReply(card: Card, requestId: string, reply: Reply): Card {
  if (card.pending !== requestId) return card;
  const { pending, ...rest } = card;
  if (reply.ok) return { ...rest, question: { ...card.question, open: false }, closed: "answered" };
  if (reply.reason === "stale")
    return { ...rest, question: { ...card.question, open: false }, closed: "answered-elsewhere" };
  return rest;
}

export function reduceCard(card: Card, event: CardEvent): Card {
  switch (event.type) {
    case "question":
      return onQuestion(card, event.question);
    case "feedback":
      return { ...card, feedback: event.text };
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
  const answer: Answer = {
    requestId,
    runId,
    questionId,
    expectedVersion: version,
    draftDigest: digest,
    choice,
    ...(choice === "revise" ? { feedback: card.feedback } : {}),
  };
  return { card: { ...card, pending: requestId }, answer };
}
