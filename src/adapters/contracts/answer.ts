import { z } from "zod";
import type { Answer } from "../../domain/approval.ts";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const subject = {
  requestId: id,
  runId: id,
  questionId: id,
  expectedVersion: z
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER - 1),
  draftDigest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
};
const envelope = z.strictObject({
  protocol: z.literal(1),
  type: z.literal("answer"),
  payload: z.discriminatedUnion("choice", [
    z.strictObject({ ...subject, choice: z.literal("approve") }),
    z.strictObject({
      ...subject,
      choice: z.literal("revise"),
      feedback: z.string().max(8192).trim().optional(),
    }),
  ]),
});

export function decodeAnswer(input: unknown): Answer | undefined {
  const parsed = envelope.safeParse(input);
  return parsed.success ? parsed.data.payload : undefined;
}
