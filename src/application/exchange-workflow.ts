import { claimName } from "../domain/library.ts";
import type { Diagnostic, Permission, WorkflowDocument } from "../domain/revision.ts";
import { compileWorkflow } from "./compile-workflow.ts";
import { createWorkflow, readRevision, type LibraryContext, type LibraryDeps } from "./library.ts";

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

function portable(document: WorkflowDocument): WorkflowDocument {
  const { schemaVersion, entry, limits, budgets, roles, nodes, layout } = document;
  const assets = document.assets.map(({ id, path, text, requires }) =>
    requires ? { id, path, text, requires } : { id, path, text },
  );
  const modelSlots = Object.fromEntries(
    Object.keys(document.modelSlots).map((slot) => [slot, null]),
  );
  return { schemaVersion, entry, limits, budgets, modelSlots, assets, roles, nodes, layout };
}

export async function exportTeam(
  deps: LibraryDeps,
  ctx: LibraryContext,
  workflowId: string,
  revision: number,
): Promise<PortableTeam | undefined> {
  const stored = await readRevision(deps, ctx, workflowId, revision);
  if (!stored) return undefined;
  const workflow = portable(stored.document);
  return {
    format: "orchestra-team",
    schemaVersion: 1,
    name: stored.name,
    workflow,
    assetDigests: Object.fromEntries(workflow.assets.map((a) => [a.id, deps.hash(a.text)])),
    requiredCapabilities: [...new Set(workflow.roles.map((role) => role.permission))].sort(),
  };
}

export async function previewImport(
  deps: LibraryDeps,
  ctx: LibraryContext,
  team: PortableTeam,
): Promise<ImportPreview> {
  const { entries } = await deps.store.read(ctx.projectId);
  const claimed = claimName(entries, team.name);
  const compiled = compileWorkflow(team.workflow, deps.hash);
  return {
    name: team.name,
    ...(claimed.ok
      ? {}
      : { nameConflict: { reason: claimed.reason, conflictWith: claimed.conflictWith } }),
    missingBindings: Object.keys(team.workflow.modelSlots).sort(),
    requiredCapabilities: team.requiredCapabilities,
    assetDigests: team.assetDigests,
    diagnostics: compiled.ok ? [] : compiled.diagnostics,
  };
}

export function confirmImport(
  deps: LibraryDeps,
  ctx: LibraryContext,
  team: PortableTeam,
  name = team.name,
) {
  return createWorkflow(deps, ctx, name, team.workflow);
}
