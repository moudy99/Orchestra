import { z } from "zod";
import { firstDuplicate, type Report } from "../../domain/evidence.ts";
import { reportError } from "./report-errors.ts";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const text = z.string().min(1).max(8192).regex(/\S/);
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const notes = z.array(text).max(512);
const model = z.strictObject({ instanceId: id, model: text });
const artifact = z.strictObject({ id, digest });
const coverage = z.strictObject({
  id,
  outcome: z.enum(["passed", "failed", "blocked", "not-applicable"]),
  evidence: text,
});

function unique<T extends z.ZodType<string | { id: string }>>(item: T, min = 0) {
  return z
    .array(item)
    .min(min)
    .max(512)
    .superRefine((items, ctx) => {
      const index = firstDuplicate(items.map((x) => (typeof x === "string" ? x : x.id)));
      if (index >= 0)
        ctx.addIssue({
          code: "custom",
          path: typeof items[index] === "string" ? [index] : [index, "id"],
          message: "Duplicate ID",
        });
    });
}
const envelope = {
  schemaVersion: z.literal(1),
  runId: id,
  visitId: id,
  assignmentId: id,
  attemptId: id,
  eventId: id,
  snapshotDigest: digest,
  head: id,
  parentDigests: unique(artifact),
  requestedModel: model,
  actualModel: model,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  status: z.literal("completed"),
};
function variant<K extends Report["kind"], S extends z.ZodRawShape>(kind: K, shape: S) {
  return z.strictObject({ ...envelope, kind: z.literal(kind), payload: z.strictObject(shape) });
}
const task = z.strictObject({
  id,
  paths: unique(text, 1),
  predecessors: unique(id),
  criterionIds: unique(id, 1),
  issueIds: unique(id),
  verification: text,
  rollback: text,
});
const finding = z.strictObject({
  id,
  trigger: text,
  impact: text,
  location: text,
  evidence: text,
  correction: text,
});
const score = z.strictObject({
  id,
  value: z.number().min(0).max(10),
  reason: text,
  evidence: text,
});
const decision = z.strictObject({
  id,
  aliases: unique(id),
  reproduction: text,
  decision: z.enum(["valid", "invalid", "unresolved"]),
  rationale: text,
  evidence: text,
});
const envelopeSchema = z.strictObject({ ...envelope, kind: z.unknown() });
const schema = z.discriminatedUnion("kind", [
  variant("requirements", {
    revision: z.int().positive(),
    goal: text,
    criteria: unique(z.strictObject({ id, expected: text }), 1),
    assumptions: notes,
    exclusions: notes,
    unresolved: notes,
  }),
  variant("plan", { scopeDigest: digest, expectedParent: id, tasks: unique(task, 1) }),
  variant("implementation", {
    parent: id,
    paths: unique(text, 1),
    attemptedIds: unique(id),
    checks: notes.min(1),
    risks: notes,
  }),
  variant("review", { baseline: id, findings: unique(finding), rechecks: unique(coverage) }),
  variant("scores", { scores: unique(score) }),
  variant("test", {
    environment: text,
    checks: notes.min(1),
    coverage: unique(coverage, 1),
    defects: unique(z.strictObject({ id, reproduction: text, evidence: text })),
  }),
  variant("bugs", { decisions: unique(decision) }),
  variant("task", { outcome: z.enum(["done", "fix"]), summary: text, findings: notes }),
  variant("final", {
    scopeDigest: digest,
    commits: unique(id, 1),
    coverage: unique(coverage, 1),
    artifacts: unique(artifact, 1),
    advisories: unique(id),
    rejectedBugs: unique(id),
    limitations: notes,
    usage: z
      .strictObject({ inputTokens: z.int().nonnegative(), outputTokens: z.int().nonnegative() })
      .nullable(),
  }),
]);

export function decodeReport(
  input: unknown,
): { ok: true; report: Report } | ReturnType<typeof reportError> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const kind = input && typeof input === "object" && "kind" in input ? input.kind : undefined;
    const variantSchema = schema.options.find((option) => option.shape.kind.value === kind);
    return reportError(variantSchema ?? envelopeSchema, result.error.issues[0].path);
  }
  if (Date.parse(result.data.finishedAt) < Date.parse(result.data.startedAt))
    return reportError(envelopeSchema, ["finishedAt"]);
  return { ok: true, report: result.data };
}
