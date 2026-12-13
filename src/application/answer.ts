import { decideAnswer } from "../domain/approval.ts";
import type { Answer, Context, Intent, Question, Reply } from "../domain/approval.ts";

export type Decision = Readonly<{ answer: Answer; reply: Intent }>;
export type Receipt = Decision & Context & { digest: string };

// Serialize reads and writes together. An exception must roll back every change.
export type AnswerTransaction = {
  receipt(ctx: Context, requestId: string): Receipt | undefined;
  question(projectId: string, runId: string): Question | undefined;
  // Close the subject, record its decision and receipt, and reserve the intent together.
  accept(receipt: Receipt, approvedDigest: string | undefined): void;
};
export type AnswerStore = {
  transact<T>(work: (tx: AnswerTransaction) => T): T;
};

export function answer(store: AnswerStore, ctx: Context, command: Answer, digest: string): Reply {
  return store.transact<Reply>((tx) => {
    // A committed answer has already closed the question when its reply is lost.
    const prior = tx.receipt(ctx, command.requestId);
    if (prior) return prior.digest === digest ? prior.reply : { ok: false, reason: "key-conflict" };
    const question = tx.question(ctx.projectId, command.runId);
    const reply = decideAnswer(ctx, question, command);
    if (!reply.ok) return reply;
    const receipt = {
      projectId: ctx.projectId,
      actorId: ctx.actorId,
      answer: command,
      digest,
      reply,
    };
    tx.accept(receipt, command.choice === "approve" ? command.draftDigest : undefined);
    return reply;
  });
}

export function readAnswer(
  store: AnswerStore,
  ctx: Context,
  requestId: string,
): Decision | undefined {
  return store.transact((tx) => {
    const receipt = tx.receipt(ctx, requestId);
    if (!receipt) return undefined;
    return { answer: receipt.answer, reply: receipt.reply };
  });
}
