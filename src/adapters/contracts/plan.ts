import { z } from "zod";
import type { Plan } from "../../domain/plan.ts";

const id = z.string().regex(/^[A-Za-z0-9_:/-]{1,128}$/);
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const text = z.string().trim().min(1).max(4096);
const path = z
  .string()
  .max(512)
  .regex(/^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)*$/)
  .refine((value) => !value.split("/").includes(".."));
const ids = z.array(id).max(256);
const task = z.strictObject({
  id,
  dependsOn: ids,
  criterionIds: ids,
  issueIds: ids,
  paths: z.array(path).min(1).max(256),
  outcome: text,
  verification: text,
});
const envelope = z.strictObject({
  protocol: z.literal(1),
  type: z.literal("plan"),
  payload: z.strictObject({
    planId: id,
    scopeDigest: digest,
    expectedParent: z.string().regex(/^[a-f0-9]{40}$/),
    tasks: z.array(task).min(1).max(256),
    rollback: text,
  }),
});

export function decodePlan(input: unknown): Plan | undefined {
  const parsed = envelope.safeParse(input);
  return parsed.success ? parsed.data.payload : undefined;
}
