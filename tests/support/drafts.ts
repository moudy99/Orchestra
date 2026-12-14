import type {
  Draft,
  LibraryContext,
  LibraryDeps,
  LibraryResult,
} from "../../src/application/library.ts";
import { publishRevision } from "../../src/application/library.ts";
import type { DraftKey, DraftStore, EditorDraft } from "../../src/application/recover-draft.ts";

export function draftStore() {
  const records = new Map<string, { draft: EditorDraft; version: number }>();
  let version = 0;
  const id = (key: DraftKey) => JSON.stringify([key.projectId, key.actorId, key.workflowId]);
  const store: DraftStore = {
    read: async (key) => structuredClone(records.get(id(key))),
    replace: async (key, expected, next) => {
      await Promise.resolve();
      if ((records.get(id(key))?.version ?? 0) !== expected) return false;
      if (next) records.set(id(key), { draft: structuredClone(next), version: ++version });
      else records.delete(id(key));
      return true;
    },
  };
  return { store, snapshot: () => JSON.stringify([...records]) };
}

export function heldPublish(library: LibraryDeps) {
  const calls: { ctx: LibraryContext; draft: Draft; resolve: (r: LibraryResult) => void }[] = [];
  const publish = (ctx: LibraryContext, draft: Draft) =>
    new Promise<LibraryResult>((resolve) => calls.push({ ctx, draft, resolve }));
  const deliver = async (index: number, result?: LibraryResult) => {
    const call = calls[index];
    call.resolve(result ?? (await publishRevision(library, call.ctx, call.draft)));
  };
  return { publish, calls, deliver };
}

export const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
