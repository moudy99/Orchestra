import { canonical } from "../domain/canonical.ts";
import { claimName, normalizeName, refuseLifecycle, type LibraryEntry } from "../domain/library.ts";
import {
  compareDocuments,
  issue,
  type Diagnostic,
  type ModelBinding,
  type WorkflowDocument,
} from "../domain/revision.ts";
import { compileWorkflow, type CompiledGraph } from "./compile-workflow.ts";
import { deepFreeze } from "./start.ts";

export type LibraryContext = Readonly<{ projectId: string; actorId: string }>;
export type StoredRevision = Readonly<{
  workflowId: string;
  revision: number;
  parent: number | null;
  name: string;
  executionDigest: string;
  document: WorkflowDocument;
  graph: CompiledGraph;
}>;
export type QuarantinedRevision = Readonly<{
  workflowId: string;
  revision: number;
  parent: number | null;
  name: string;
  executionDigest: string;
  document: unknown;
}>;
export type RevisionKey = Readonly<{ workflowId: string; revision: number }>;
export type LibraryIndex = Readonly<{
  version: number;
  entries: readonly LibraryEntry[];
  revisions: readonly StoredRevision[];
  quarantined?: readonly QuarantinedRevision[];
  broken?: readonly RevisionKey[];
  damaged?: readonly string[];
  recovered?: boolean;
}>;
export type LibraryStore = Readonly<{
  read: (projectId: string) => Promise<LibraryIndex>;
  replace: (projectId: string, expectedVersion: number, next: LibraryIndex) => Promise<boolean>;
}>;
export type LibraryDeps = Readonly<{
  store: LibraryStore;
  hash: (text: string) => string;
  newWorkflowId: () => string;
  now: () => string;
}>;
export type LibraryReason =
  | "not-found"
  | "starter-protected"
  | "archived"
  | "not-archived"
  | "blank-name"
  | "name-taken"
  | "invalid"
  | "stale-parent"
  | "contention";
export type LibraryResult =
  | Readonly<{ ok: true; entry: LibraryEntry; revision: number; replayed: boolean }>
  | Readonly<{
      ok: false;
      reason: LibraryReason;
      conflictWith?: string;
      current?: Readonly<{ revision: number; changes: readonly string[] }>;
      diagnostics?: readonly Diagnostic[];
    }>;
export type Draft = Readonly<{
  workflowId: string;
  expectedParent: number;
  document: WorkflowDocument;
}>;

export const starterId = "full-team";
export const squadId = "dev-squad";
const builtInIds: ReadonlySet<string> = new Set([starterId, squadId]);

type Decision = Readonly<{ result: LibraryResult; next?: Omit<LibraryIndex, "version"> }>;

function refuse(
  reason: LibraryReason,
  details: Omit<Extract<LibraryResult, { ok: false }>, "ok" | "reason"> = {},
): Decision {
  return { result: { ok: false, reason, ...details } };
}

async function mutate(
  deps: LibraryDeps,
  ctx: LibraryContext,
  decide: (index: LibraryIndex) => Decision,
) {
  const { projectId } = ctx;
  for (let attempt = 0; attempt < 5; attempt++) {
    const index = await deps.store.read(projectId);
    const { result, next } = decide(index);
    if (!next) return result;
    if (
      await deps.store.replace(projectId, index.version, {
        ...next,
        version: index.version + 1,
        quarantined: next.quarantined ?? index.quarantined,
      })
    )
      return result;
  }
  return refuse("contention").result;
}

function snapshot<T>(value: T): T {
  return deepFreeze(structuredClone(value));
}

function current(index: LibraryIndex, entry: LibraryEntry) {
  return index.revisions.find(
    (r) => r.workflowId === entry.workflowId && r.revision === entry.currentRevision,
  );
}

function damaged(path: string): Decision {
  return refuse("invalid", { diagnostics: [issue("damaged-revision", path)] });
}

function replaceEntry(index: LibraryIndex, entry: LibraryEntry, revisions = index.revisions) {
  const entries = index.entries.map((e) => (e.workflowId === entry.workflowId ? entry : e));
  return {
    result: { ok: true, entry, revision: entry.currentRevision, replayed: false } as const,
    next: { entries, revisions },
  };
}

type NewWorkflow = Readonly<{
  workflowId: string;
  name: string;
  document: WorkflowDocument;
  builtIn?: boolean;
}>;

function addWorkflow(
  index: LibraryIndex,
  deps: LibraryDeps,
  { workflowId, name, document, builtIn = false }: NewWorkflow,
): Decision {
  if (
    index.entries.some((e) => e.workflowId === workflowId) ||
    (!builtIn && builtInIds.has(workflowId))
  )
    throw Error("Workflow ID is already in use or reserved");
  const claimed = claimName(index.entries, name);
  if (!claimed.ok) return refuse(claimed.reason, { conflictWith: claimed.conflictWith });
  const compiled = compileWorkflow(document, deps.hash);
  if (!compiled.ok) return refuse("invalid", { diagnostics: compiled.diagnostics });
  const { executionDigest } = compiled.revision;
  const entry = {
    workflowId,
    name: claimed.name,
    normalizedName: claimed.normalizedName,
    currentRevision: 1,
    archived: false,
    builtIn,
    updatedAt: deps.now(),
  };
  const stored = {
    workflowId,
    revision: 1,
    parent: null,
    name: entry.name,
    executionDigest,
    document,
    graph: compiled.graph,
  };
  return {
    result: { ok: true, entry, revision: 1, replayed: false },
    next: { entries: [...index.entries, entry], revisions: [...index.revisions, stored] },
  };
}

export function installStarter(
  deps: LibraryDeps,
  ctx: LibraryContext,
  name: string,
  document: WorkflowDocument,
  workflowId = starterId,
) {
  const copy = snapshot(document);
  return mutate(deps, ctx, (index) => {
    const entry = index.entries.find((e) => e.workflowId === workflowId);
    if (entry && !entry.builtIn) throw Error("The built-in ID belongs to another workflow");
    if (entry)
      return { result: { ok: true, entry, revision: entry.currentRevision, replayed: true } };
    return addWorkflow(index, deps, { workflowId, name, document: copy, builtIn: true });
  });
}

export function bindStarterModels(
  deps: LibraryDeps,
  ctx: LibraryContext,
  models: Readonly<Record<string, ModelBinding>>,
  workflowId = starterId,
) {
  return mutate(deps, ctx, (index) => {
    const entry = index.entries.find((e) => e.workflowId === workflowId && e.builtIn);
    if (!entry) return refuse("not-found");
    const latest = current(index, entry);
    const unbound = latest && Object.values(latest.document.modelSlots).every((b) => b === null);
    if (!latest || !unbound)
      return { result: { ok: true, entry, revision: entry.currentRevision, replayed: true } };
    const slots = Object.keys(latest.document.modelSlots).map((slot) => [
      slot,
      models[slot] ?? null,
    ]);
    const document = { ...latest.document, modelSlots: Object.fromEntries(slots) };
    const draft = { workflowId, expectedParent: entry.currentRevision, document };
    return decidePublish(index, snapshot(draft), deps, "bind-starter-models");
  });
}

export function createWorkflow(
  deps: LibraryDeps,
  ctx: LibraryContext,
  name: string,
  document: WorkflowDocument,
) {
  const workflowId = deps.newWorkflowId();
  const copy = snapshot(document);
  return mutate(deps, ctx, (index) =>
    addWorkflow(index, deps, { workflowId, name, document: copy }),
  );
}

export function duplicateWorkflow(
  deps: LibraryDeps,
  ctx: LibraryContext,
  sourceId: string,
  name: string,
) {
  const workflowId = deps.newWorkflowId();
  return mutate(deps, ctx, (index) => {
    const source = index.entries.find((e) => e.workflowId === sourceId);
    if (!source) return refuse("not-found");
    const stored = current(index, source);
    if (!stored) return damaged("/entries");
    return addWorkflow(index, deps, { workflowId, name, document: stored.document });
  });
}

function decidePublish(
  index: LibraryIndex,
  draft: Draft,
  deps: LibraryDeps,
  action: "publish" | "bind-starter-models" = "publish",
): Decision {
  const entry = index.entries.find((e) => e.workflowId === draft.workflowId);
  if (!entry) return refuse("not-found");
  const same = (r: StoredRevision) => canonical(r.document) === canonical(draft.document);
  const prior = index.revisions.find(
    (r) => r.workflowId === entry.workflowId && r.parent === draft.expectedParent && same(r),
  );
  if (prior) return { result: { ok: true, entry, revision: prior.revision, replayed: true } };
  const refusal = refuseLifecycle(entry, action);
  if (refusal) return refuse(refusal);
  const latest = current(index, entry);
  if (entry.currentRevision !== draft.expectedParent) {
    const changes = latest ? compareDocuments(latest.document, draft.document) : [];
    return refuse("stale-parent", { current: { revision: entry.currentRevision, changes } });
  }
  if (latest && same(latest))
    return { result: { ok: true, entry, revision: latest.revision, replayed: true } };
  const compiled = compileWorkflow(draft.document, deps.hash);
  if (!compiled.ok) return refuse("invalid", { diagnostics: compiled.diagnostics });
  const revision = entry.currentRevision + 1;
  const stored: StoredRevision = {
    workflowId: entry.workflowId,
    revision,
    parent: entry.currentRevision,
    name: entry.name,
    executionDigest: compiled.revision.executionDigest,
    document: draft.document,
    graph: compiled.graph,
  };
  return replaceEntry(index, { ...entry, currentRevision: revision, updatedAt: deps.now() }, [
    ...index.revisions,
    stored,
  ]);
}

export function publishRevision(deps: LibraryDeps, ctx: LibraryContext, draft: Draft) {
  const copy = snapshot(draft);
  return mutate(deps, ctx, (index) => decidePublish(index, copy, deps));
}

function decideName(
  deps: LibraryDeps,
  index: LibraryIndex,
  workflowId: string,
  action: "rename" | "restore",
  name?: string,
): Decision {
  const entry = index.entries.find((e) => e.workflowId === workflowId);
  if (!entry) return refuse("not-found");
  const refusal = refuseLifecycle(entry, action);
  if (refusal) return refuse(refusal);
  const claimed = claimName(index.entries, name ?? entry.name, workflowId);
  if (!claimed.ok) return refuse(claimed.reason, { conflictWith: claimed.conflictWith });
  if (action === "rename" && claimed.name === entry.name)
    return { result: { ok: true, entry, revision: entry.currentRevision, replayed: true } };
  return replaceEntry(index, {
    ...entry,
    name: claimed.name,
    normalizedName: claimed.normalizedName,
    archived: false,
    updatedAt: deps.now(),
  });
}

export function renameWorkflow(
  deps: LibraryDeps,
  ctx: LibraryContext,
  workflowId: string,
  name: string,
) {
  return mutate(deps, ctx, (index) => decideName(deps, index, workflowId, "rename", name));
}

export function restoreWorkflow(
  deps: LibraryDeps,
  ctx: LibraryContext,
  workflowId: string,
  name?: string,
) {
  return mutate(deps, ctx, (index) => decideName(deps, index, workflowId, "restore", name));
}

export function archiveWorkflow(deps: LibraryDeps, ctx: LibraryContext, workflowId: string) {
  return mutate(deps, ctx, (index) => {
    const entry = index.entries.find((e) => e.workflowId === workflowId);
    if (!entry) return refuse("not-found");
    const refusal = refuseLifecycle(entry, "archive");
    if (refusal) return refuse(refusal);
    return replaceEntry(index, { ...entry, archived: true, updatedAt: deps.now() });
  });
}

export async function listWorkflows(
  deps: LibraryDeps,
  ctx: LibraryContext,
  query = "",
  archived = false,
) {
  const { entries } = await deps.store.read(ctx.projectId);
  const needle = normalizeName(query);
  return entries
    .filter((e) => e.archived === archived && e.normalizedName.includes(needle))
    .sort((a, b) => (a.normalizedName < b.normalizedName ? -1 : 1));
}

export async function readRevision(
  deps: LibraryDeps,
  ctx: LibraryContext,
  workflowId: string,
  revision: number,
) {
  const index = await deps.store.read(ctx.projectId);
  const broken = (index.broken ?? []).some(
    (key) => key.workflowId === workflowId && key.revision === revision,
  );
  if (broken) return undefined;
  return index.revisions.find((r) => r.workflowId === workflowId && r.revision === revision);
}
