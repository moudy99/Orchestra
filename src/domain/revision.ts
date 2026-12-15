import { canonical } from "./canonical.ts";

export type Permission = "read-only" | "isolated-test" | "edit-and-commit";
export type ModelChoice = Readonly<{ primary: string; fallbacks: readonly string[] }>;
export type Binding = Readonly<{ provider: string; model: string }>;
export type ModelOption = Readonly<{ id: string; value: string | boolean }>;
export type ModelBinding = Readonly<{
  instanceId: string;
  model: string;
  options?: readonly ModelOption[];
}>;
export type ApprovalPolicy = Readonly<{ approval: "always" | "follow-thread" }>;
export type NodeSettings = Readonly<{ fixAbove?: number }>;
export const defaultFixAbove = 5;
export type Asset = Readonly<{ id: string; path: string; text: string; requires?: Permission }>;
export const permissionRank: Readonly<Record<Permission, number>> = {
  "read-only": 0,
  "isolated-test": 1,
  "edit-and-commit": 2,
};
export type Role = Readonly<{
  id: string;
  name: string;
  prompt: string;
  skills: readonly string[];
  inputs: string;
  output: string;
  artifact: string;
  permission: Permission;
  model: ModelChoice;
}>;
export type Input = Readonly<{ from: string; report: string }>;
export type Assignment = Readonly<{
  id: string;
  role: string;
  model?: ModelChoice;
  inputs: readonly Input[];
}>;
export type Edge = Readonly<{ outcome: string; to: string; repeat?: string }>;
export type Node = Readonly<{
  id: string;
  label: string;
  kind: string;
  assignments: readonly Assignment[];
  edges: readonly Edge[];
  settings?: NodeSettings;
}>;
export type WorkflowDocument = Readonly<{
  schemaVersion: 2;
  entry: string;
  limits: Readonly<Record<string, number>>;
  budgets: Readonly<Record<string, number>>;
  modelSlots: Readonly<Record<string, ModelBinding | null>>;
  policy: ApprovalPolicy;
  assets: readonly Asset[];
  roles: readonly Role[];
  nodes: readonly Node[];
  layout: Readonly<Record<string, Readonly<{ x: number; y: number }>>>;
}>;

export type Diagnostic = Readonly<{
  code: string;
  path: string;
  message: string;
  outcome?: string;
}>;

export type FrozenRole = Readonly<{
  prompt: string;
  skills: readonly string[];
  inputs: string;
  output: string;
  artifact: string;
  permission: Permission;
  model: ModelChoice;
}>;
export type FrozenAssignment = Readonly<{
  node: string;
  role: string;
  model: ModelChoice;
  override: boolean;
  inputs: readonly Input[];
}>;
export type FrozenNode = Readonly<{
  kind: string;
  assignments: readonly string[];
  edges: Readonly<Record<string, Readonly<{ to: string; repeat?: string }>>>;
  settings?: NodeSettings;
}>;
export type FrozenRevision = Readonly<{
  schemaVersion: 2;
  entry: string;
  limits: Readonly<Record<string, number>>;
  budgets: Readonly<Record<string, number>>;
  modelSlots: Readonly<Record<string, ModelBinding | null>>;
  policy: ApprovalPolicy;
  roles: Readonly<Record<string, FrozenRole>>;
  assignments: Readonly<Record<string, FrozenAssignment>>;
  nodes: Readonly<Record<string, FrozenNode>>;
  assetDigests: Readonly<Record<string, string>>;
  executionDigest: string;
  sourceMap: Readonly<Record<string, string>>;
}>;
export type Frozen =
  | Readonly<{ ok: true; revision: FrozenRevision }>
  | Readonly<{ ok: false; diagnostics: readonly Diagnostic[] }>;

type Hash = (text: string) => string;

const messages = {
  "duplicate-id": "This ID is already used by an earlier element of the same kind.",
  "unknown-slot": "This model slot is not declared.",
  "missing-asset": "This prompt or skill reference has no matching asset.",
  "unknown-role": "This assignment refers to an undeclared role.",
  "invalid-assignments": "This step kind does not allow this number of assignments.",
  "missing-route": "A declared outcome of this step has no route.",
  "unexpected-route": "This step kind cannot produce this outcome.",
  "unknown-target": "This route leads to an undeclared step.",
  "unknown-entry": "The entry step is not declared.",
  "unknown-kind": "This step kind is not a supported built-in policy.",
  unreachable: "This step cannot be reached from the entry.",
  "no-exit": "This step cannot reach completion.",
  "malformed-input": "No upstream step produces this report.",
  "input-not-guaranteed": "This input is not produced on every path to its consumer.",
  "invalid-repeat": "This return needs a declared positive counter.",
  "repeat-without-exit": "This step has no route out of its repeat.",
  "uncounted-return": "This route returns to an earlier step without consuming an allowance.",
  "missing-approval": "A successful path can skip human approval.",
  "missing-report": "A successful path can skip the final report.",
  "unapproved-writer": "This writer can run before human approval.",
  "invalid-permission": "This role's access exceeds what this step kind allows.",
  "writer-after-report": "This writer can run after the final report.",
  "stale-input": "A later commit can change the code before this input is used.",
  "unsafe-path":
    "Asset paths must be relative, stay inside the workflow folder and avoid device names.",
  "ambiguous-path": "Another asset already uses this path, ignoring letter case.",
  "unsupported-schema": "Only workflow schema 2 is supported.",
  "skill-exceeds-role": "This skill needs more access than its role allows.",
  "duplicate-binding": "This alternate uses the same provider and model as an earlier candidate.",
  "prompt-exceeds-role": "This prompt needs more access than its role allows.",
  "blank-asset": "Asset text cannot be blank.",
  "invalid-setting": "Only a score review step can carry a settings block.",
  "missing-requirements": "Every path to approval must pass a requirements step.",
  "damaged-revision": "This saved revision cannot be loaded.",
} as const;

export function issue(code: keyof typeof messages, path: string): Diagnostic {
  return { code, path, message: messages[code] };
}

function duplicates(ids: readonly string[], path: (index: number) => string) {
  const seen = new Set<string>();
  return ids.flatMap((id, index) => {
    if (seen.has(id)) return [issue("duplicate-id", path(index))];
    seen.add(id);
    return [];
  });
}

function checkModel(doc: WorkflowDocument, model: ModelChoice, path: string) {
  const slots = [model.primary, ...model.fallbacks];
  const found = duplicates(slots, (i) => path + (i ? "/fallbacks/" + (i - 1) : "/primary"));
  const bound = new Set<string>();
  slots.forEach((slot, i) => {
    const at = path + (i ? "/fallbacks/" + (i - 1) : "/primary");
    if (!Object.hasOwn(doc.modelSlots, slot)) return void found.push(issue("unknown-slot", at));
    const binding = doc.modelSlots[slot];
    if (!binding) return;
    const pair = canonical([binding.instanceId, binding.model]);
    if (bound.has(pair)) found.push(issue("duplicate-binding", at));
    bound.add(pair);
  });
  return found;
}

function exceeds(asset: Asset, role: Role) {
  return permissionRank[asset.requires ?? "read-only"] > permissionRank[role.permission];
}

function checkRoles(doc: WorkflowDocument) {
  const assets = new Map(doc.assets.map((asset) => [asset.id, asset]));
  return doc.roles.flatMap((role, r) => {
    const at = "/roles/" + r;
    const found = [...checkModel(doc, role.model, at + "/model")];
    const prompt = assets.get(role.prompt);
    if (!prompt) found.push(issue("missing-asset", at + "/prompt"));
    else if (exceeds(prompt, role)) found.push(issue("prompt-exceeds-role", at + "/prompt"));
    found.push(...duplicates(role.skills, (i) => at + "/skills/" + i));
    role.skills.forEach((skill, i) => {
      const asset = assets.get(skill);
      if (!asset) found.push(issue("missing-asset", at + "/skills/" + i));
      else if (exceeds(asset, role)) found.push(issue("skill-exceeds-role", at + "/skills/" + i));
    });
    return found;
  });
}

function checkAssignments(doc: WorkflowDocument) {
  const roles = new Set(doc.roles.map((role) => role.id));
  return doc.nodes.flatMap((node, n) =>
    node.assignments.flatMap((assignment, a) => {
      const at = "/nodes/" + n + "/assignments/" + a;
      const found = assignment.model ? checkModel(doc, assignment.model, at + "/model") : [];
      if (!roles.has(assignment.role)) found.push(issue("unknown-role", at + "/role"));
      const ports = assignment.inputs.map((input) => input.from + ":" + input.report);
      found.push(...duplicates(ports, (i) => at + "/inputs/" + i));
      return found;
    }),
  );
}

const safeSegment = /^[A-Za-z0-9_-]([A-Za-z0-9_.-]*[A-Za-z0-9_-])?$/;
const device = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

function checkPaths(doc: WorkflowDocument) {
  const seen = new Set<string>();
  return doc.assets.flatMap((asset, i) => {
    const at = "/assets/" + i + "/path";
    const parts = asset.path.split("/");
    if (asset.path.length > 512 || !parts.every((p) => safeSegment.test(p) && !device.test(p)))
      return [issue("unsafe-path", at)];
    const folded = asset.path.toLowerCase();
    if (seen.has(folded)) return [issue("ambiguous-path", at)];
    seen.add(folded);
    return [];
  });
}

function identityIssues(doc: WorkflowDocument) {
  const assignments = doc.nodes.flatMap((node, n) =>
    node.assignments.map((a, i) => [a.id, "/nodes/" + n + "/assignments/" + i] as const),
  );
  return [
    ...duplicates(
      doc.assets.map((a) => a.id),
      (i) => "/assets/" + i + "/id",
    ),
    ...duplicates(
      doc.roles.map((r) => r.id),
      (i) => "/roles/" + i + "/id",
    ),
    ...duplicates(
      doc.nodes.map((n) => n.id),
      (i) => "/nodes/" + i + "/id",
    ),
    ...duplicates(
      assignments.map(([id]) => id),
      (i) => assignments[i][1] + "/id",
    ),
    ...doc.nodes.flatMap((node, n) =>
      duplicates(
        node.edges.map((edge) => edge.outcome),
        (i) => "/nodes/" + n + "/edges/" + i + "/outcome",
      ),
    ),
  ];
}

function validThreshold(value: number | undefined) {
  return value === undefined || (Number.isSafeInteger(value) && value >= 0 && value <= 10);
}

function checkSettings(doc: WorkflowDocument) {
  return doc.nodes.flatMap((node, n) =>
    node.kind === "score-review" && !validThreshold(node.settings?.fixAbove)
      ? [issue("invalid-setting", "/nodes/" + n + "/settings/fixAbove")]
      : [],
  );
}

export function checkDocument(doc: WorkflowDocument): readonly Diagnostic[] {
  if ((doc.schemaVersion as number) !== 2) return [issue("unsupported-schema", "/schemaVersion")];
  const blank = doc.assets.flatMap((asset, i) =>
    asset.text.trim() ? [] : [issue("blank-asset", "/assets/" + i + "/text")],
  );
  return [
    ...identityIssues(doc),
    ...checkPaths(doc),
    ...checkSettings(doc),
    ...blank,
    ...checkRoles(doc),
    ...checkAssignments(doc),
  ];
}

function sortedRecord<T, V>(items: readonly T[], key: (item: T) => string, value: (item: T) => V) {
  const entries = items.map((item) => [key(item), value(item)] as const);
  return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
}

function freezeNodes(doc: WorkflowDocument) {
  const roles = new Map(doc.roles.map((role) => [role.id, role]));
  const assignments: Record<string, FrozenAssignment> = {};
  const nodes: Record<string, FrozenNode> = {};
  for (const node of doc.nodes) {
    for (const a of node.assignments) {
      const role = roles.get(a.role);
      if (!role) throw Error("Unchecked role " + a.role);
      const model = a.model ?? role.model;
      const inputs = [...a.inputs].sort((x, y) => (canonical(x) < canonical(y) ? -1 : 1));
      assignments[a.id] = { node: node.id, role: a.role, model, override: !!a.model, inputs };
    }
    const settings = freezeSettings(node);
    nodes[node.id] = {
      kind: node.kind,
      assignments: node.assignments.map((a) => a.id).sort(),
      edges: sortedRecord(
        node.edges,
        (e) => e.outcome,
        ({ to, repeat }) => ({ to, repeat }),
      ),
      ...settings,
    };
  }
  const sorted = <V>(record: Record<string, V>) =>
    sortedRecord(
      Object.keys(record),
      (k) => k,
      (k) => record[k],
    );
  return { assignments: sorted(assignments), nodes: sorted(nodes) };
}

/** A score review always freezes with its effective threshold, so the default is not a difference. */
function freezeSettings(node: Node) {
  if (node.kind === "score-review")
    return { settings: { fixAbove: node.settings?.fixAbove ?? defaultFixAbove } };
  if (!node.settings) return {};
  return { settings: { ...node.settings } };
}

function sourceMap(doc: WorkflowDocument) {
  const map: Record<string, string> = {};
  doc.roles.forEach((role, r) => (map["role:" + role.id] = "/roles/" + r));
  doc.nodes.forEach((node, n) => {
    map["node:" + node.id] = "/nodes/" + n;
    node.assignments.forEach((a, i) => {
      const at = "/nodes/" + n + "/assignments/" + i;
      map["assignment:" + a.id] = at;
      a.inputs.forEach(
        (input, k) =>
          (map[["port", a.id, input.from, input.report].join(":")] = at + "/inputs/" + k),
      );
    });
    node.edges.forEach(
      (e, i) => (map["edge:" + node.id + ":" + e.outcome] = "/nodes/" + n + "/edges/" + i),
    );
  });
  return map;
}

export function freezeRevision(doc: WorkflowDocument, hash: Hash): Frozen {
  const diagnostics = checkDocument(doc);
  if (diagnostics.length) return { ok: false, diagnostics };
  const assetDigests = sortedRecord(
    doc.assets,
    (a) => a.id,
    (a) => hash(a.text),
  );
  const roles = sortedRecord(
    doc.roles,
    (role) => role.id,
    ({ id: _id, name: _name, prompt, skills, ...rest }) => ({
      ...rest,
      prompt: assetDigests[prompt],
      skills: skills.map((skill) => assetDigests[skill]),
    }),
  );
  const { entry, limits, budgets, modelSlots, policy } = doc;
  const executable = {
    schemaVersion: 2,
    entry,
    limits,
    budgets,
    modelSlots,
    policy,
    roles,
    ...freezeNodes(doc),
  };
  const executionDigest = hash(
    canonical({ ...executable, assignments: withoutOverride(executable.assignments) }),
  );
  return {
    ok: true,
    revision: {
      ...executable,
      schemaVersion: 2,
      assetDigests,
      executionDigest,
      sourceMap: sourceMap(doc),
    },
  };
}

function withoutOverride(assignments: Readonly<Record<string, FrozenAssignment>>) {
  return Object.fromEntries(
    Object.entries(assignments).map(([id, { override: _override, ...rest }]) => [id, rest]),
  );
}

function elements(doc: WorkflowDocument): Map<string, readonly [string, string]> {
  const { assets, roles, nodes, layout, ...settings } = doc;
  const listed = (name: string, items: readonly Readonly<{ id: string }>[]) =>
    items.map(
      (item, i) => [name + ":" + item.id, ["/" + name + "/" + i, canonical(item)]] as const,
    );
  return new Map([
    ...Object.entries(settings).map(
      ([key, value]) => [key, ["/" + key, canonical(value)]] as const,
    ),
    ["layout", ["/layout", canonical(layout)]] as const,
    ...listed("assets", assets),
    ...listed("roles", roles),
    ...listed("nodes", nodes),
  ]);
}

export function compareDocuments(current: WorkflowDocument, draft: WorkflowDocument): string[] {
  const before = elements(current);
  const after = elements(draft);
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
    (key) => before.get(key)?.[1] !== after.get(key)?.[1],
  );
  return changed.map((key) => after.get(key)?.[0] ?? "current:" + before.get(key)?.[0]).sort();
}
