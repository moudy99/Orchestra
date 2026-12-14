import type { WorkflowDocument } from "../domain/revision.ts";
import type { Draft, LibraryContext, LibraryReason, LibraryResult } from "./library.ts";

export type DraftKey = Readonly<LibraryContext & { workflowId: string }>;
export type Conflict = Readonly<{ revision: number; changes: readonly string[] }>;
export type EditorDraft = Readonly<{
  projectId: string;
  actorId: string;
  workflowId: string;
  parentRevision: number;
  generation: number;
  savedGeneration: number;
  pending?: number;
  document: WorkflowDocument;
  selectedId: string | null;
  conflict?: Conflict;
  failure?: LibraryReason;
}>;
export type DraftStore = Readonly<{
  read: (key: DraftKey) => Promise<Readonly<{ draft: EditorDraft; version: number }> | undefined>;
  replace: (key: DraftKey, version: number, next: EditorDraft | undefined) => Promise<boolean>;
}>;
export type RecoverDeps = Readonly<{
  drafts: DraftStore;
  publish: (ctx: LibraryContext, draft: Draft) => Promise<LibraryResult>;
  copy: (ctx: LibraryContext, name: string, document: WorkflowDocument) => Promise<LibraryResult>;
}>;
export type DraftView = Readonly<{ draft: EditorDraft; dirty: boolean }>;
export type DraftRefusal = "not-found" | "stale-generation" | "no-conflict" | "contention";
export type DraftResult =
  Readonly<{ ok: true; view: DraftView }> | Readonly<{ ok: false; reason: DraftRefusal }>;
export type Edit = Readonly<{
  expectedGeneration: number;
  parentRevision: number;
  document: WorkflowDocument;
  selectedId: string | null;
}>;

type Change = (current: EditorDraft | undefined) => EditorDraft | undefined | DraftRefusal;

function view(draft: EditorDraft): DraftView {
  return { draft, dirty: draft.generation !== draft.savedGeneration };
}

async function change(
  deps: RecoverDeps,
  key: DraftKey,
  apply: Change,
): Promise<DraftResult | undefined> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const stored = await deps.drafts.read(key);
    const next = apply(stored && structuredClone(stored.draft));
    if (typeof next === "string") return { ok: false, reason: next };
    if (await deps.drafts.replace(key, stored?.version ?? 0, next))
      return next ? { ok: true, view: view(next) } : undefined;
  }
  return { ok: false, reason: "contention" };
}

function keyOf(ctx: LibraryContext, workflowId: string): DraftKey {
  return { projectId: ctx.projectId, actorId: ctx.actorId, workflowId };
}

export async function restoreDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
): Promise<DraftView | undefined> {
  const stored = await deps.drafts.read(keyOf(ctx, workflowId));
  return stored && view(stored.draft);
}

export async function discardDraft(deps: RecoverDeps, ctx: LibraryContext, workflowId: string) {
  return (await change(deps, keyOf(ctx, workflowId), () => undefined)) ?? { ok: true };
}

export async function recordEdit(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  edit: Edit,
): Promise<DraftResult> {
  const key = keyOf(ctx, workflowId);
  const document = structuredClone(edit.document);
  const result = await change(deps, key, (current) => {
    if ((current?.generation ?? 0) !== edit.expectedGeneration) return "stale-generation";
    const base = current ?? { ...key, parentRevision: edit.parentRevision, savedGeneration: 0 };
    return {
      ...base,
      generation: edit.expectedGeneration + 1,
      document,
      selectedId: edit.selectedId,
    };
  });
  return result ?? { ok: false, reason: "not-found" };
}

function settle(generation: number, parent: number, result: LibraryResult): Change {
  return (current) => {
    if (!current || current.parentRevision !== parent) return current;
    const { pending, conflict, failure, ...rest } = current;
    const settled = pending === generation ? rest : { ...rest, ...(pending ? { pending } : {}) };
    if (result.ok) {
      const savedGeneration = Math.max(current.savedGeneration, generation);
      return { ...settled, parentRevision: result.revision, savedGeneration };
    }
    if (generation !== current.generation)
      return { ...settled, ...(conflict ? { conflict } : {}), ...(failure ? { failure } : {}) };
    if (result.reason === "stale-parent" && result.current)
      return { ...settled, conflict: result.current };
    return { ...settled, failure: result.reason };
  };
}

export async function saveDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
): Promise<DraftResult> {
  const key = keyOf(ctx, workflowId);
  let started: EditorDraft | undefined;
  const begun = await change(deps, key, (current) => {
    if (!current) return "not-found";
    started = { ...current, pending: current.generation };
    return started;
  });
  if (!begun?.ok || !started) return begun ?? { ok: false, reason: "not-found" };
  const { generation, parentRevision, document } = started;
  const result = await deps.publish(ctx, { workflowId, expectedParent: parentRevision, document });
  const settled = await change(deps, key, settle(generation, parentRevision, result));
  return settled ?? { ok: false, reason: "not-found" };
}

export async function reapplyDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
): Promise<DraftResult> {
  const result = await change(deps, keyOf(ctx, workflowId), (current) => {
    if (!current) return "not-found";
    if (!current.conflict) return "no-conflict";
    const { conflict, failure, ...rest } = current;
    return { ...rest, parentRevision: conflict.revision };
  });
  return result ?? { ok: false, reason: "not-found" };
}

export async function copyDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  name: string,
): Promise<LibraryResult | Readonly<{ ok: false; reason: "not-found" | "no-conflict" }>> {
  const key = keyOf(ctx, workflowId);
  const stored = await deps.drafts.read(key);
  if (!stored) return { ok: false, reason: "not-found" };
  if (!stored.draft.conflict) return { ok: false, reason: "no-conflict" };
  const copied = await deps.copy(ctx, name, stored.draft.document);
  if (copied.ok) await deps.drafts.replace(key, stored.version, undefined);
  return copied;
}
