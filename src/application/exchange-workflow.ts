import { claimName } from "../domain/library.ts";
import type {
  Asset,
  Assignment,
  Diagnostic,
  Edge,
  Node,
  Permission,
  Role,
  WorkflowDocument,
} from "../domain/revision.ts";
import { compileWorkflow } from "./compile-workflow.ts";
import { scanCredentials } from "./scan-credentials.ts";
import {
  createWorkflow,
  readRevision,
  type LibraryContext,
  type LibraryDeps,
  type LibraryResult,
} from "./library.ts";

export type PortableTeam = Readonly<{
  format: "orchestra-team";
  schemaVersion: 1;
  name: string;
  workflow: WorkflowDocument;
  assetDigests: Readonly<Record<string, string>>;
  requiredCapabilities: readonly Permission[];
}>;
export type ImportPreview = Readonly<{
  name: string;
  nameConflict?: Readonly<{ reason: "blank-name" | "name-taken"; conflictWith?: string }>;
  missingBindings: readonly string[];
  requiredCapabilities: readonly Permission[];
  assetDigests: Readonly<Record<string, string>>;
  diagnostics: readonly Diagnostic[];
}>;
export type ExportResult =
  | Readonly<{ ok: true; team: PortableTeam }>
  | Readonly<{ ok: false; reason: "not-found" }>
  | Readonly<{ ok: false; reason: "invalid"; diagnostics: readonly Diagnostic[] }>;

export const maxPackageBytes = 1_048_576;
export const maxTeamName = 200;

function fault(code: string, path: string, message: string): Diagnostic {
  return { code, path, message };
}

function record<T>(value: Readonly<Record<string, T>>, copy: (item: T) => T): Record<string, T> {
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
}

function portableAsset({ id, path, text, requires }: Asset): Asset {
  return requires ? { id, path, text, requires } : { id, path, text };
}

function portableRole(role: Role): Role {
  const { id, name, prompt, skills, inputs, output, artifact, permission, model } = role;
  const choice = { primary: model.primary, fallbacks: [...model.fallbacks] };
  return {
    id,
    name,
    prompt,
    skills: [...skills],
    inputs,
    output,
    artifact,
    permission,
    model: choice,
  };
}

function portableAssignment({ id, role, model, inputs }: Assignment): Assignment {
  const copied = inputs.map(({ from, report }) => ({ from, report }));
  if (!model) return { id, role, inputs: copied };
  return {
    id,
    role,
    inputs: copied,
    model: { primary: model.primary, fallbacks: [...model.fallbacks] },
  };
}

function portableEdge({ outcome, to, repeat }: Edge): Edge {
  return repeat ? { outcome, to, repeat } : { outcome, to };
}

function portableNode({ id, label, kind, assignments, edges, settings }: Node): Node {
  const node = {
    id,
    label,
    kind,
    assignments: assignments.map(portableAssignment),
    edges: edges.map(portableEdge),
  };
  return settings ? { ...node, settings: { ...settings } } : node;
}

function portable(document: WorkflowDocument): WorkflowDocument {
  return {
    schemaVersion: document.schemaVersion,
    entry: document.entry,
    limits: record(document.limits, Number),
    budgets: record(document.budgets, Number),
    modelSlots: Object.fromEntries(Object.keys(document.modelSlots).map((slot) => [slot, null])),
    policy: { approval: document.policy.approval },
    assets: document.assets.map(portableAsset),
    roles: document.roles.map(portableRole),
    nodes: document.nodes.map(portableNode),
    layout: record(document.layout, ({ x, y }) => ({ x, y })),
  };
}

function capabilities(workflow: WorkflowDocument): Permission[] {
  return [...new Set(workflow.roles.map((role) => role.permission))].sort();
}

function digestFaults(team: PortableTeam, hash: (text: string) => string) {
  const scanned = scanCredentials(team.workflow, "/workflow");
  const refused = new Set(scanned.map((d) => d.path));
  const found = team.workflow.assets.flatMap((asset, i) => {
    const at = "/workflow/assets/" + i;
    if (refused.has(at))
      return [fault("credential-material", at, "Asset text appears to contain a credential.")];
    return team.assetDigests[asset.id] === hash(asset.text)
      ? []
      : [fault("asset-mismatch", at, "Asset bytes do not match their declared digest.")];
  });
  found.push(
    ...scanCredentials(team.workflow, "/workflow").filter(
      (d) => !d.path.startsWith("/workflow/assets/"),
    ),
  );
  if (Object.keys(team.assetDigests).length !== team.workflow.assets.length)
    found.push(
      fault("asset-mismatch", "/assetDigests", "Declared digests do not match the assets."),
    );
  return found;
}

export function checkPackage(team: PortableTeam, hash: (text: string) => string): Diagnostic[] {
  const found = digestFaults(team, hash);
  if (Object.values(team.workflow.modelSlots).some((binding) => binding !== null))
    found.push(
      fault("bound-slot", "/workflow/modelSlots", "A portable team cannot carry provider access."),
    );
  const declared = JSON.stringify([...team.requiredCapabilities].sort());
  if (declared !== JSON.stringify(capabilities(team.workflow)))
    found.push(
      fault(
        "capability-mismatch",
        "/requiredCapabilities",
        "Declared capabilities differ from what the roles need.",
      ),
    );
  return found;
}

function exportFaults(team: PortableTeam, hash: (text: string) => string) {
  const found = checkPackage(team, hash);
  if (team.name.length > maxTeamName)
    found.push(fault("name-too-long", "/name", "The team name exceeds 200 characters."));
  if (!found.length && new TextEncoder().encode(JSON.stringify(team)).length > maxPackageBytes)
    found.push(fault("too-large", "", "The package exceeds 1 MiB."));
  return found;
}

export async function exportTeam(
  deps: LibraryDeps,
  ctx: LibraryContext,
  workflowId: string,
  revision: number,
): Promise<ExportResult> {
  const stored = await readRevision(deps, ctx, workflowId, revision);
  if (!stored) return { ok: false, reason: "not-found" };
  const workflow = portable(stored.document);
  const team: PortableTeam = {
    format: "orchestra-team",
    schemaVersion: 1,
    name: stored.name,
    workflow,
    assetDigests: Object.fromEntries(workflow.assets.map((a) => [a.id, deps.hash(a.text)])),
    requiredCapabilities: capabilities(workflow),
  };
  const diagnostics = exportFaults(team, deps.hash);
  return diagnostics.length ? { ok: false, reason: "invalid", diagnostics } : { ok: true, team };
}

export async function previewImport(
  deps: LibraryDeps,
  ctx: LibraryContext,
  team: PortableTeam,
): Promise<ImportPreview> {
  const copy = structuredClone(team);
  const { entries } = await deps.store.read(ctx.projectId);
  const claimed = claimName(entries, copy.name);
  const integrity = checkPackage(copy, deps.hash);
  const compiled = integrity.length ? undefined : compileWorkflow(copy.workflow, deps.hash);
  return {
    name: copy.name,
    ...(claimed.ok
      ? {}
      : { nameConflict: { reason: claimed.reason, conflictWith: claimed.conflictWith } }),
    missingBindings: Object.keys(copy.workflow.modelSlots).sort(),
    requiredCapabilities: copy.requiredCapabilities,
    assetDigests: copy.assetDigests,
    diagnostics: integrity.length || !compiled || compiled.ok ? integrity : compiled.diagnostics,
  };
}

export async function confirmImport(
  deps: LibraryDeps,
  ctx: LibraryContext,
  team: PortableTeam,
  name = team.name,
): Promise<LibraryResult> {
  const copy = structuredClone(team);
  const diagnostics = checkPackage(copy, deps.hash);
  if (diagnostics.length) return { ok: false, reason: "invalid", diagnostics };
  return createWorkflow(deps, ctx, name, portable(copy.workflow));
}
