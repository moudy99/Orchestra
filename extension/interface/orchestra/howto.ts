type Model = Readonly<{ instanceId: string; model: string }>;
type ExampleAgent = Readonly<{
  role: string;
  name: string;
  permission: string;
  model: Model;
  skills: readonly string[];
}>;
type ExampleStop = Readonly<{
  node: string;
  label: string;
  kind: string;
  agents: readonly string[];
  edges: readonly [];
}>;

export const addExample = [
  "/add-orch Bug Squad: a team of 4 that fixes one bug at a time.",
  "1. Maya · Requirements Analyst · Opus 5.5 · reads only. Interviews me and writes the acceptance criteria.",
  "2. Leo · Implementer · GPT-6.3 Astra · writes and commits code. Fixes the bug, test first.",
  "3. Sara · Code Reviewer · Opus 5.5 · reads only. Reviews the change and scores each finding from 1 to 10.",
  "4. Nora · Reporter · Sonnet 5.5 · reads only. Writes the final summary.",
  "Route: Maya interviews, I answer her open questions, Leo builds, Sara reviews, Nora reports.",
  "Loop: when Sara scores a finding above 5, the change goes back to Leo, at most 3 times.",
].join("\n");

export const editExample = [
  "/edit-orch bug-squad",
  "1. Leo: use Sonnet 5.5 instead of GPT-6.3 Astra.",
  "2. Sara: her role becomes Security Reviewer. New system prompt: Review only for security: injection, leaked secrets and unsafe file access.",
  "3. Nora: add a skill: End the report with a short checklist for the release notes.",
  "4. Loop: send the change back to Leo for a finding above 7, at most 2 times.",
].join("\n");

const opus = { instanceId: "claudeAgent", model: "claude-opus-5-5" };
const sonnet = { instanceId: "claudeAgent", model: "claude-sonnet-5-5" };
const astra = { instanceId: "codex", model: "gpt-6.3-astra" };

export const exampleModels: Readonly<Record<string, Model>> = {
  "Opus 5.5": opus,
  "Sonnet 5.5": sonnet,
  "GPT-6.3 Astra": astra,
};

export const promptParts: readonly Readonly<{ part: string; meaning: string }>[] = [
  { part: "Name · Role", meaning: "shown in the menu as Maya (Requirements Analyst)" },
  { part: "Model", meaning: "a model T3 Code has, such as Opus 5.5 or GPT-6.3 Astra" },
  { part: "reads only, writes and commits code, tests", meaning: "what the agent may do" },
  { part: "Route and Loop", meaning: "the order of the steps and when work goes back" },
];

export const editable: readonly string[] = [
  "an agent's person name and role",
  "its model",
  "what it may do",
  "its system prompt, the instructions it always follows",
  "its skills, extra instructions added to its prompt",
  "the route, its loops and their limits",
];

function agent(
  role: string,
  name: string,
  permission: string,
  model: Model,
  skills: readonly string[] = [],
) {
  return { role, name, permission, model, skills } satisfies ExampleAgent;
}

export const addedAgents: readonly ExampleAgent[] = [
  agent("analyst", "Maya (Requirements Analyst)", "read-only", opus),
  agent("implementer", "Leo (Implementer)", "edit-and-commit", astra),
  agent("reviewer", "Sara (Code Reviewer)", "read-only", opus),
  agent("reporter", "Nora (Reporter)", "read-only", sonnet),
];

export const editedAgents: readonly ExampleAgent[] = [
  agent("analyst", "Maya (Requirements Analyst)", "read-only", opus),
  agent("implementer", "Leo (Implementer)", "edit-and-commit", sonnet),
  agent("reviewer", "Sara (Security Reviewer)", "read-only", opus),
  agent("reporter", "Nora (Reporter)", "read-only", sonnet, [
    "reporter/skills/release-notes-checklist",
  ]),
];

export const editChanges: readonly string[] = [
  "Leo now works on Sonnet 5.5.",
  "Sara is the Security Reviewer and follows the new system prompt.",
  "Nora has one more skill.",
  "A finding above 7 goes back to Leo, at most 2 times.",
];

function stop(node: string, kind: string, agents: readonly string[]): ExampleStop {
  return { node, label: node, kind, agents, edges: [] };
}

export const exampleRoute: readonly ExampleStop[] = [
  stop("interview", "requirements", ["analyst"]),
  stop("confirm", "human", []),
  stop("implement", "change", ["implementer"]),
  stop("review", "inspect", ["reviewer"]),
  stop("score", "score-review", ["reviewer"]),
  stop("report", "summarize", ["reporter"]),
];
