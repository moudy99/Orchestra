import type { Runtime } from "./runtime.ts";

export function reportSchemas({ Schema }: Runtime) {
  const text = Schema.String;
  const head = { head: text };
  const finding = Schema.Struct({ id: text, title: text, evidence: text, location: text });
  const bug = Schema.Struct({ id: text, title: text, reproduction: text, evidence: text });
  const verdict = Schema.Literals(["valid", "invalid", "inconclusive"]);
  return {
    requirements: Schema.Struct({
      requirements: text,
      openQuestions: Schema.Array(text),
      discovery: Schema.optional(text),
    }),
    plan: Schema.Struct({ plan: text }),
    implementation: Schema.Struct({ ...head, branch: text, summary: text }),
    review: Schema.Struct({ ...head, findings: Schema.Array(finding) }),
    scores: Schema.Struct({
      ...head,
      decisions: Schema.Array(Schema.Struct({ id: text, score: Schema.Number, reason: text })),
    }),
    test: Schema.Struct({
      ...head,
      passedCoverage: Schema.Boolean,
      summary: text,
      bugs: Schema.Array(bug),
    }),
    bugs: Schema.Struct({
      ...head,
      decisions: Schema.Array(Schema.Struct({ id: text, verdict, rationale: text })),
    }),
    final: Schema.Struct({ ...head, report: text }),
    task: Schema.Struct({
      head: Schema.optional(text),
      outcome: Schema.Literals(["done", "fix"]),
      summary: text,
      findings: Schema.Array(text),
    }),
  };
}

export type ReportKind = keyof ReturnType<typeof reportSchemas>;
