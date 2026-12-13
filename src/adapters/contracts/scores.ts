import { z } from "zod";
import type { Score } from "../../domain/decisions.ts";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const text = z.string().min(1).max(8192).regex(/\S/);
const evaluation = z.strictObject({
  protocol: z.literal(1),
  reviewId: id,
  head: id,
  scores: z
    .array(z.strictObject({ id, score: z.number().min(0).max(10), reason: text, evidence: text }))
    .max(512),
});

export function decodeScores(
  input: unknown,
): Readonly<{ reviewId: string; head: string; scores: readonly Score[] }> | undefined {
  const parsed = evaluation.safeParse(input);
  if (!parsed.success) return undefined;
  const { reviewId, head, scores } = parsed.data;
  return { reviewId, head, scores };
}
