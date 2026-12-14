export type Destination = Readonly<{ instanceId: string; model: string }>;
export type Model = Destination &
  Readonly<{
    options: Readonly<Record<string, string>>;
    system: boolean;
    isolated: boolean;
    tools: readonly string[];
  }>;
export type Binding = Pick<Model, "instanceId" | "model" | "options"> &
  Readonly<{
    projectId: string;
    assignmentId: string;
    roleId: string;
    revision: number;
    grantId: string;
    channel: "system";
    tools: readonly string[];
    promptDigest: string;
    skillIds: readonly string[];
    skillDigests: readonly string[];
  }>;

export function permissions(
  model: Model,
  ceiling: readonly string[],
  policy: readonly string[],
  granted: readonly string[],
) {
  return Object.freeze(
    ceiling.filter((tool) => [policy, granted, model.tools].every((list) => list.includes(tool))),
  );
}

export type Failure =
  "quota" | "rate-limit" | "permission" | "cancelled" | "incompatible" | "unknown";
export type Route = Readonly<{
  current: Binding;
  alternates: readonly Binding[];
  inputDigests: readonly string[];
}>;

function compatible(a: Binding, b: Binding) {
  return (
    a.projectId === b.projectId &&
    a.assignmentId === b.assignmentId &&
    a.promptDigest === b.promptDigest &&
    a.tools.length === b.tools.length &&
    a.tools.every((t) => b.tools.includes(t)) &&
    b.tools.every((t) => a.tools.includes(t))
  );
}

export function alternate(
  route: Route,
  used: readonly Destination[],
  allowed: (route: Route) => boolean,
) {
  const { current, alternates, inputDigests } = route;
  for (const [index, candidate] of alternates.entries()) {
    if (!compatible(current, candidate)) continue;
    if (used.some((p) => p.instanceId === candidate.instanceId && p.model === candidate.model))
      continue;
    const next = { current: candidate, alternates: alternates.slice(index + 1), inputDigests };
    if (allowed(next)) return next;
  }
  return undefined;
}
