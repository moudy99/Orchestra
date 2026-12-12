import { validateTeam } from "../domain/team.ts";
import { z } from "zod";
import data from "../../templates/full-team.json" with { type: "json" };
import catalog from "../../templates/catalog.json" with { type: "json" };

const text = z.string().trim().min(1);
const key = z.string().regex(/^[a-z][a-z0-9-]*$/);
const limit = z.int().positive();
const agent = z.strictObject({
  name: text,
  systemPrompt: text,
  inputs: text,
  output: text,
  artifact: z.string().regex(/^[a-z][a-z0-9-]*\.md$/),
  permissions: z.enum(["read-only", "isolated-test", "edit-and-commit"]),
  model: z.strictObject({ primary: key, fallbacks: z.array(key) }),
});
const schema = z.strictObject({
  id: z.literal("full-team"),
  name: text,
  version: z.literal(1),
  entry: z.literal("interview"),
  reviewFixAbove: z.literal(5),
  limits: z.strictObject({
    reviewFixes: limit,
    bugFixes: limit,
    totalFixes: limit,
    fixesPerIssue: limit,
    maxSteps: limit,
    runMinutes: limit,
    stepMinutes: limit,
  }),
  modelSlots: z.record(key, z.strictObject({ provider: text, model: text }).nullable()),
  agents: z.record(key, agent),
  steps: z.array(
    z.strictObject({
      id: key,
      kind: key,
      agents: z.array(key),
      next: z.record(key, key),
    }),
  ),
});

export type Team = z.infer<typeof schema>;

export function parseTeam(input: unknown): Team {
  const team = schema.parse(input);
  validateTeam(team);
  return team;
}

export const fullTeam = parseTeam(data);
if (catalog.default !== fullTeam.id || catalog.templates[fullTeam.id] !== "full-team.json")
  throw Error("Full Team must be the default");
