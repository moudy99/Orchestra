import type { WorkflowDocument } from "../domain/revision.ts";
import type { Draft, LibraryContext, LibraryReason, LibraryResult } from "./library.ts";

export type DraftKey = Readonly<LibraryContext & { workflowId: string }>;
export type Conflict = Readonly<{ revision: number; changes: readonly string[] }>;
export type EditorDraft = Readonly<{
  projectId: string;
  actorId: string;
  workflowId: string;
  draftId: string;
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
  newDraftId: () => string;
}>;
export type Expected = Readonly<{ draftId?: string; generation: number }>;
export type DraftView = Readonly<{ draft: EditorDraft; dirty: boolean }>;
export type DraftRefusal = "not-found" | "stale-generation" | "no-conflict" | "contention";
export type DraftResult =
  Readonly<{ ok: true; view: DraftView }> | Readonly<{ ok: false; reason: DraftRefusal }>;
export type Edit = Readonly<{
  expected: Expected;
  parentRevision: number;
  document: WorkflowDocument;
  selectedId: string | null;
}>;

type Change = (current: EditorDraft | undefined) => EditorDraft | undefined | DraftRefusal;

function view(draft: EditorDraft): DraftView {
  return { draft, dirty: draft.generation !== draft.savedGeneration };
}

function stale(current: EditorDraft | undefined, expected: Expected) {
  return (
    current?.draftId !== expected.draftId || (current?.generation ?? 0) !== expected.generation
  );
}

function guarded(expected: Expected, apply: (current: EditorDraft) => ReturnType<Change>): Change {
  return (current) => {
    if (!current) return "not-found";
    return stale(current, expected) ? "stale-generation" : apply(current);
  };
}

async function change(deps: RecoverDeps, key: DraftKey, apply: Change): Promise<DraftResult> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const stored = await deps.drafts.read(key);
    const next = apply(stored && structuredClone(stored.draft));
    if (typeof next === "string") return { ok: false, reason: next };
    if (await deps.drafts.replace(key, stored?.version ?? 0, next))
      return next ? { ok: true, view: view(next) } : { ok: false, reason: "not-found" };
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

export async function discardDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  expected: Expected,
): Promise<Readonly<{ ok: true }> | Readonly<{ ok: false; reason: DraftRefusal }>> {
  const result = await change(
    deps,
    keyOf(ctx, workflowId),
    guarded(expected, () => undefined),
  );
  return result.ok || result.reason === "not-found" ? { ok: true } : result;
}

export function recordEdit(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  edit: Edit,
): Promise<DraftResult> {
  const key = keyOf(ctx, workflowId);
  const document = structuredClone(edit.document);
  const fresh = { ...key, draftId: deps.newDraftId(), parentRevision: edit.parentRevision };
  return change(deps, key, (current) => {
    if (stale(current, edit.expected)) return "stale-generation";
    const base = current ?? { ...fresh, savedGeneration: 0 };
    return {
      ...base,
      generation: edit.expected.generation + 1,
      document,
      selectedId: edit.selectedId,
    };
  });
}

function settle(started: EditorDraft, result: LibraryResult): Change {
  const { draftId, generation, parentRevision } = started;
  return (current) => {
    if (!current || current.draftId !== draftId) return current;
    const { pending, ...unpended } = current;
    const kept = pending === generation ? unpended : current;
    const ignored = current.parentRevision !== parentRevision;
    if (ignored || (!result.ok && generation !== current.generation)) return kept;
    const { conflict, failure, ...clean } = kept;
    if (result.ok) {
      const savedGeneration = Math.max(current.savedGeneration, generation);
      return { ...clean, parentRevision: result.revision, savedGeneration };
    }
    if (result.reason === "stale-parent" && result.current)
      return { ...clean, conflict: result.current };
    return { ...clean, failure: result.reason };
  };
}

export async function saveDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  expected: Expected,
): Promise<DraftResult> {
  const key = keyOf(ctx, workflowId);
  const begun = await change(
    deps,
    key,
    guarded(expected, (current) => ({ ...current, pending: current.generation })),
  );
  if (!begun.ok) return begun;
  const started = begun.view.draft;
  const { parentRevision, document } = started;
  const result = await deps.publish(ctx, { workflowId, expectedParent: parentRevision, document });
  return change(deps, key, settle(started, result));
}

export function reapplyDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  expected: Expected,
): Promise<DraftResult> {
  return change(
    deps,
    keyOf(ctx, workflowId),
    guarded(expected, (current) => {
      if (!current.conflict) return "no-conflict";
      const { conflict, failure, ...rest } = current;
      return { ...rest, parentRevision: conflict.revision };
    }),
  );
}

export async function copyDraft(
  deps: RecoverDeps,
  ctx: LibraryContext,
  workflowId: string,
  expected: Expected,
  name: string,
): Promise<LibraryResult | Readonly<{ ok: false; reason: DraftRefusal }>> {
  const key = keyOf(ctx, workflowId);
  const stored = await deps.drafts.read(key);
  if (!stored) return { ok: false, reason: "not-found" };
  if (stale(stored.draft, expected)) return { ok: false, reason: "stale-generation" };
  if (!stored.draft.conflict) return { ok: false, reason: "no-conflict" };
  const copied = await deps.copy(ctx, name, stored.draft.document);
  if (copied.ok) await deps.drafts.replace(key, stored.version, undefined);
  return copied;
}
