import { z } from "zod";
import type { Event } from "../domain/decisions.ts";

const id = z.string().trim().min(1);
const ids = z.array(id).refine((items) => new Set(items).size === items.length);
const scored = z.strictObject({ id, score: z.number().min(0).max(10) });
const assessed = z.strictObject({ id, valid: z.boolean() });
const report = z.strictObject({ agent: id, head: id, passedCoverage: z.literal(true), bugs: ids });
const minutes = z.number().nonnegative().default(0);
const event = z.discriminatedUnion("step", [
  z.strictObject({ step: z.literal("interview"), draft: id, minutes }),
  z.strictObject({
    step: z.literal("confirm"),
    draft: id,
    decision: z.enum(["approve", "revise"]),
    minutes,
  }),
  z.strictObject({ step: z.literal("plan"), ready: z.literal(true), minutes }),
  z.strictObject({ step: z.literal("implement"), head: id, minutes }),
  z.strictObject({ step: z.literal("review"), head: id, findings: ids, minutes }),
  z.strictObject({ step: z.literal("score"), head: id, decisions: z.array(scored), minutes }),
  z.strictObject({ step: z.literal("test"), reports: z.array(report), minutes }),
  z.strictObject({ step: z.literal("validate"), head: id, decisions: z.array(assessed), minutes }),
  z.strictObject({ step: z.literal("report"), head: id, published: z.literal(true), minutes }),
]);

export function* decodeEvents(inputs: readonly unknown[]): Generator<Event | null> {
  for (const input of inputs) {
    const parsed = event.safeParse(input);
    yield parsed.success ? parsed.data : null;
  }
}
