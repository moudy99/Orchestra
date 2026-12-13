import type { Question, Intent } from "../../src/domain/approval.ts";
import type { Receipt, AnswerTransaction } from "../../src/application/answer.ts";

type State = {
  question: Question;
  approvedDigest?: string;
  receipts: Receipt[];
  events: Receipt[];
  intents: Intent[];
};

// A synchronous callback models one serial transaction. Publish only after success.
export function answerStore(question: Question, saved?: State) {
  let state: State = structuredClone(saved ?? { question, receipts: [], events: [], intents: [] });
  let interrupt = false;
  return {
    snapshot: () => structuredClone(state),
    failNextCommit() {
      interrupt = true;
    },
    transact<T>(work: (tx: AnswerTransaction) => T): T {
      const draft = structuredClone(state);
      const current = draft.question;
      const result = work({
        receipt: (ctx, key) =>
          draft.receipts.find(
            (r) =>
              r.actorId === ctx.actorId &&
              r.projectId === ctx.projectId &&
              r.answer.requestId === key,
          ),
        question: (project, run) =>
          current.projectId === project && current.runId === run ? current : undefined,
        accept(receipt, approvedDigest) {
          draft.question = { ...current, open: false, version: current.version + 1 };
          draft.approvedDigest = approvedDigest;
          draft.events.push(receipt);
          draft.intents.push(receipt.reply);
          if (interrupt) {
            interrupt = false;
            throw Error("interrupted after reservation");
          }
          draft.receipts.push(receipt);
        },
      });
      state = structuredClone(draft);
      return result;
    },
  };
}
