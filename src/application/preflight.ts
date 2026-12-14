import { permissions, type Model, type Binding } from "../domain/binding.ts";

type Selection = { slot: string; skills: readonly string[] };
type Assignment = { projectId: string; assignmentId: string } & Partial<Selection>;
type Skill = { id: string; body: string; tools: readonly string[] };
type ApprovedRole = {
  projectId: string;
  roleId: string;
  revision: number;
  agent: string;
  system: string;
  tools: readonly string[];
  defaults: Selection;
  skills: readonly Skill[];
};
type Access = {
  resolve: (slot: string) => Model | undefined;
  grantId: string;
  policy: readonly string[];
  granted: readonly string[];
  allowed: (model: Model) => boolean;
  digest: (text: string) => string;
};

export function preflight(assignment: Assignment, role: ApprovedRole, access: Access) {
  const { projectId, assignmentId } = assignment;
  const refuse = (reason: string) => ({ ok: false, projectId, assignmentId, reason }) as const;
  if (projectId !== role.projectId || !role.agent.trim() || !role.system.trim())
    return refuse("missing-role");
  const model = access.resolve(assignment.slot ?? role.defaults.slot);
  if (!model) return refuse("unsupported-model");
  if (!model.system) return refuse("missing-system-channel");
  if (!model.isolated || !access.allowed(model)) return refuse("denied-destination");
  const tools = permissions(model, role.tools, access.policy, access.granted);
  const skillDigests: string[] = [];
  const skillIds = Object.freeze([...(assignment.skills ?? role.defaults.skills)]);
  for (const id of skillIds) {
    const matches = role.skills.filter((skill) => skill.id === id);
    if (matches.length !== 1 || !matches[0].body.trim()) return refuse("missing-skill");
    const [skill] = matches;
    if (skill.tools.some((tool) => !tools.includes(tool))) return refuse("forbidden-tool");
    skillDigests.push(access.digest(skill.body));
  }
  const { roleId, revision } = role;
  const { instanceId, model: name, options } = model;
  const promptDigest = access.digest(
    JSON.stringify([roleId, revision, role.agent, role.system, skillIds, skillDigests]),
  );
  const binding: Binding = Object.freeze({
    projectId,
    assignmentId,
    roleId,
    revision,
    instanceId,
    model: name,
    options: Object.freeze({ ...options }),
    grantId: access.grantId,
    channel: "system",
    tools,
    promptDigest,
    skillIds,
    skillDigests: Object.freeze(skillDigests),
  });
  return { ok: true, binding } as const;
}
