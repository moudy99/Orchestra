type Role = {
  permissions: string;
  model: { primary: string; fallbacks: string[] };
};
type Step = { id: string; kind: string; agents: string[]; next: Record<string, string> };
type Binding = { provider: string; model: string };

export type TeamPolicy = {
  entry: string;
  reviewFixAbove: number;
  limits: {
    reviewFixes: number;
    bugFixes: number;
    totalFixes: number;
    fixesPerIssue: number;
    maxSteps: number;
    runMinutes: number;
    stepMinutes: number;
  };
  modelSlots: Record<string, Binding | null>;
  agents: Record<string, Role>;
  steps: Step[];
};

// The built-in workflow has a fixed safety contract. A user-defined
// workflow will need its own validation policy.
const routes = [
  ["interview", "requirements", "analyst", { draft: "confirm" }],
  ["confirm", "human", null, { approve: "plan", revise: "interview" }],
  ["plan", "design", "planner", { ready: "implement" }],
  ["implement", "change", "implementer", { committed: "review" }],
  ["review", "inspect", "reviewer", { reviewed: "score" }],
  ["score", "score-review", "staff", { fix: "plan", pass: "test" }],
  ["test", "parallel-tests", "testers", { collected: "validate" }],
  ["validate", "validate-bugs", "staff", { fix: "plan", pass: "report" }],
  ["report", "summarize", "reporter", { published: "completed" }],
] as const;

function checkRoles(team: TeamPolicy, step: Step, role: string | null) {
  const names = step.agents;
  if (role === null) {
    if (names.length) throw Error("Only the user can confirm");
    return;
  }
  if (role === "testers") {
    if (!names.length || new Set(names).size !== names.length)
      throw Error("Expected distinct testers");
    for (const name of names) {
      if (team.agents[name]?.permissions !== "isolated-test") throw Error("Invalid tester " + name);
    }
    return;
  }
  if (names.length !== 1 || names[0] !== role) throw Error("Invalid assignment at " + step.id);
  const expected = role === "implementer" ? "edit-and-commit" : "read-only";
  if (team.agents[role]?.permissions !== expected) throw Error("Invalid permissions for " + role);
}

function checkRoute(team: TeamPolicy, [id, kind, role, edges]: (typeof routes)[number]) {
  const step = team.steps.find((s) => s.id === id);
  if (!step || step.kind !== kind) throw Error("Missing step " + id);
  if (Object.keys(step.next).length !== Object.keys(edges).length)
    throw Error("Unexpected routes at " + id);
  for (const [outcome, target] of Object.entries(edges))
    if (step.next[outcome] !== target) throw Error("Unsafe route at " + id);
  checkRoles(team, step, role);
}

function checkModelSlots(team: TeamPolicy) {
  for (const { model } of Object.values(team.agents)) {
    const slots = [model.primary, ...model.fallbacks];
    if (new Set(slots).size !== slots.length) throw Error("Duplicate model slot");
    if (slots.some((id) => !Object.hasOwn(team.modelSlots, id))) throw Error("Unknown model slot");
  }
}

export function validateTeam(team: TeamPolicy) {
  if (team.steps.length !== routes.length) throw Error("Unexpected step count");
  for (const route of routes) checkRoute(team, route);
  checkModelSlots(team);
}

export function nextModel(team: TeamPolicy, role: string, attempted: string[], error?: string) {
  if (attempted.length && error !== "quota" && error !== "rate-limit") return null;
  const { primary, fallbacks } = team.agents[role].model;
  if (!team.modelSlots[primary]) return null;
  if (!attempted.length) return error === undefined ? primary : null;
  const previous = attempted.map((id) => team.modelSlots[id]);
  return (
    fallbacks.find((slot) => {
      const binding = team.modelSlots[slot];
      if (!binding) return false;
      return !previous.some(
        (old) => old?.provider === binding.provider && old.model === binding.model,
      );
    }) ?? null
  );
}
