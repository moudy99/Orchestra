import { readFileSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { CompiledGraph } from "../application/compile-workflow.ts";
import { canonical } from "../domain/canonical.ts";
import type {
  Assignment,
  Asset,
  ModelBinding,
  Node,
  Role,
  WorkflowDocument,
} from "../domain/revision.ts";
import { authoringSchema, type Team } from "./team-schema.ts";

type Step = Team["steps"][number];

export function readAsset(root: string, ...parts: string[]) {
  const path = realpathSync(join(root, ...parts));
  const local = relative(root, path);
  if (local !== parts.join(sep)) throw Error("Expected a local file at " + parts.join("/"));
  const text = readFileSync(path, "utf8").replaceAll("\r\n", "\n").trim();
  if (!text) throw Error("Empty file " + local);
  return text;
}

export function skillBody(root: string, role: string, name: string) {
  const file = readAsset(root, "agents", role, "skills", name, "SKILL.md");
  const [metadata, ...body] = file.split("\n---\n");
  if (!metadata.split("\n").includes("name: " + name) || !body.join("").trim())
    throw Error("Invalid skill for " + role + ": " + name);
  return body.join("\n---\n").trim();
}

const starterInputs: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  plan: [["interview", "requirements"]],
  implement: [["plan", "plan"]],
  review: [["implement", "implementation"]],
  score: [["review", "review"]],
  test: [["implement", "implementation"]],
  validate: [["test", "test"]],
  report: [["validate", "bugs"]],
};
const starterRepeats: Readonly<Record<string, string>> = {
  "confirm:revise": "approval",
  "score:fix": "reviewFixes",
  "validate:fix": "bugFixes",
};

type Authoring = ReturnType<typeof authoringSchema.parse>;

function migrateRoles(root: string, source: Authoring) {
  const assets: Asset[] = [];
  const roles = Object.entries(source.agents).map(([id, agent]): Role => {
    const { skills, permissions, name, inputs, output, artifact, model } = agent;
    const prompt = id + "/system";
    assets.push({
      id: prompt,
      path: "agents/" + id + "/SYSTEM.md",
      text: readAsset(root, "agents", id, "SYSTEM.md"),
    });
    const skillIds = skills.map((skill) => {
      const asset = id + "/skills/" + skill;
      const path = "agents/" + id + "/skills/" + skill + "/SKILL.md";
      assets.push({ id: asset, path, text: skillBody(root, id, skill) });
      return asset;
    });
    return {
      id,
      name,
      prompt,
      skills: skillIds,
      inputs,
      output,
      artifact,
      permission: permissions,
      model,
    };
  });
  return { assets, roles };
}

function migrateNode(step: Team["steps"][number], fixAbove: number): Node {
  const inputs = (starterInputs[step.id] ?? []).map(([from, report]) => ({ from, report }));
  const assignments = step.agents.map((role): Assignment => ({
    id: step.id + "-" + role,
    role,
    inputs,
  }));
  const edges = Object.entries(step.next).map(([outcome, to]) => {
    const repeat = starterRepeats[step.id + ":" + outcome];
    return repeat ? { outcome, to, repeat } : { outcome, to };
  });
  const settings = step.kind === "score-review" ? { settings: { fixAbove } } : {};
  return { id: step.id, label: step.id, kind: step.kind, assignments, edges, ...settings };
}

/** A version 1 slot names a provider; a version 2 slot names a concrete instance. */
export function migrateSlots(slots: Team["modelSlots"]): Record<string, ModelBinding | null> {
  return Object.fromEntries(
    Object.entries(slots).map(([name, slot]) => [
      name,
      slot ? { instanceId: slot.provider, model: slot.model } : null,
    ]),
  );
}

export function migrateStarter(folder: string): WorkflowDocument {
  const root = realpathSync(folder);
  const source = authoringSchema.parse(JSON.parse(readAsset(root, "workflow.json")));
  const { assets, roles } = migrateRoles(root, source);
  const nodes = source.steps.map((step) => migrateNode(step, source.reviewFixAbove));
  const layout = Object.fromEntries(nodes.map((node, i) => [node.id, { x: 0, y: i * 120 }]));
  const { entry, limits, modelSlots } = source;
  return {
    schemaVersion: 2,
    entry,
    limits,
    budgets: {},
    modelSlots: migrateSlots(modelSlots),
    policy: { approval: "always" },
    assets,
    roles,
    nodes,
    layout,
  };
}

function promptOf(document: WorkflowDocument, role: Role) {
  const text = new Map(document.assets.map((asset) => [asset.id, asset.text]));
  return [role.prompt, ...role.skills].map((id) => text.get(id)).join("\n\n");
}

function roleDifferences(document: WorkflowDocument, team: Team) {
  const roles = new Map(document.roles.map((role) => [role.id, role]));
  return Object.entries(team.agents).flatMap(([id, agent]) => {
    const role = roles.get(id);
    if (!role) return ["roles/" + id];
    const { permissions, ...settings } = agent;
    const { id: _id, prompt: _prompt, skills: _skills, permission, ...fields } = role;
    const expected = { ...settings, permission: permissions };
    const actual = { ...fields, permission, systemPrompt: promptOf(document, role) };
    return canonical(actual) === canonical(expected) ? [] : ["roles/" + id];
  });
}

function expectedRepeat(team: Team, step: string, outcome: string) {
  const counter = starterRepeats[step + ":" + outcome];
  if (!counter) return undefined;
  const limit = counter === "approval" ? team.limits.maxSteps : team.limits[counter as "bugFixes"];
  return counter + "=" + limit;
}

function sameAssignments(node: Node | undefined, graph: CompiledGraph, team: Team, step: Step) {
  const assignments = node?.assignments ?? [];
  const inputs = (starterInputs[step.id] ?? []).map(([from, report]) => ({ from, report }));
  return (
    canonical(assignments.map((a) => a.role).sort()) === canonical([...step.agents].sort()) &&
    assignments.every(
      (a) =>
        canonical(graph.bindings[a.id]) === canonical(team.agents[a.role]?.model) &&
        canonical(graph.ports[a.id]) === canonical(inputs),
    )
  );
}

function nodeDifferences(document: WorkflowDocument, graph: CompiledGraph, team: Team) {
  const nodes = new Map(document.nodes.map((node) => [node.id, node]));
  const charged = new Map(
    graph.repeats.map((r) => [r.from + ":" + r.outcome, r.counter + "=" + r.limit]),
  );
  return team.steps.flatMap((step) => {
    const outcomes = Object.keys(step.next);
    const same =
      graph.nodes[step.id]?.kind === step.kind &&
      canonical(nodes.get(step.id)?.settings) ===
        canonical(step.kind === "score-review" ? { fixAbove: team.reviewFixAbove } : undefined) &&
      canonical(graph.conditions[step.id]) === canonical(step.next) &&
      canonical(outcomes.map((o) => charged.get(step.id + ":" + o))) ===
        canonical(outcomes.map((o) => expectedRepeat(team, step.id, o))) &&
      sameAssignments(nodes.get(step.id), graph, team, step);
    return same ? [] : ["nodes/" + step.id];
  });
}

export function compareWithV1(
  document: WorkflowDocument,
  graph: CompiledGraph,
  team: Team,
): string[] {
  const found = [...roleDifferences(document, team), ...nodeDifferences(document, graph, team)];
  if (graph.entryId !== team.entry) found.push("entry");
  if (canonical(document.limits) !== canonical(team.limits)) found.push("limits");
  if (canonical(document.modelSlots) !== canonical(migrateSlots(team.modelSlots)))
    found.push("modelSlots");
  if (document.policy.approval !== "always") found.push("policy");
  if (Object.keys(graph.nodes).length !== team.steps.length) found.push("nodes");
  return found;
}
