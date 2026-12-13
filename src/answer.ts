import { createHash } from "node:crypto";
import { decodeAnswer } from "./adapters/contracts/answer.ts";
import { answer } from "./application/answer.ts";
import type { AnswerStore } from "./application/answer.ts";
import type { Context, Reply } from "./domain/approval.ts";
export { readAnswer } from "./application/answer.ts";

// The trusted session supplies the authorized actor and project separately from the wire payload.
export function answerScope(store: AnswerStore, ctx: Context, input: unknown): Reply {
  const a = decodeAnswer(input);
  if (!a) return { ok: false, reason: "invalid-input" };
  const fields = [
    1,
    ctx.projectId,
    ctx.actorId,
    a.requestId,
    a.runId,
    a.questionId,
    a.expectedVersion,
    a.draftDigest,
    a.choice,
    a.feedback,
  ];
  const digest = createHash("sha256").update(JSON.stringify(fields)).digest("hex");
  return answer(store, ctx, a, digest);
}
