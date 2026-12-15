import { sha256 } from "../../src/adapters/artifacts/store.ts";
import { migrateStarter } from "../../src/adapters/migrate-team.ts";
import type { LibraryDeps, LibraryIndex, LibraryStore } from "../../src/application/library.ts";
import type { WorkflowDocument } from "../../src/domain/revision.ts";

type Mutable<T> = { -readonly [K in keyof T]: T[K] extends object ? Mutable<T[K]> : T[K] };
export type Editable = Mutable<WorkflowDocument>;

const base = migrateStarter("templates/full-team");

export function starter(): Editable {
  return structuredClone(base) as Editable;
}

export function edit(
  document: WorkflowDocument,
  change: (draft: Editable) => void,
): WorkflowDocument {
  const draft = structuredClone(document) as Editable;
  change(draft);
  return draft;
}

export function node(document: Editable, id: string) {
  const found = document.nodes.find((n) => n.id === id);
  if (!found) throw Error("No node " + id);
  return found;
}

export function nodeIndex(document: WorkflowDocument, id: string) {
  return document.nodes.findIndex((n) => n.id === id);
}

export function libraryStore() {
  const indexes = new Map<string, LibraryIndex>();
  const empty: LibraryIndex = { version: 0, entries: [], revisions: [] };
  let beforeReplace: (() => Promise<void>) | undefined;
  const store: LibraryStore = {
    read: async (projectId) => structuredClone(indexes.get(projectId) ?? empty),
    replace: async (projectId, expected, next) => {
      const hook = beforeReplace;
      beforeReplace = undefined;
      await hook?.();
      if ((indexes.get(projectId) ?? empty).version !== expected) return false;
      indexes.set(projectId, structuredClone(next));
      return true;
    },
  };
  let ids = 0;
  let clock = 0;
  const deps: LibraryDeps = {
    store,
    hash: sha256,
    newWorkflowId: () => "wf-" + ++ids,
    now: () => "2026-12-15T00:00:" + String(++clock).padStart(2, "0") + ".000Z",
  };
  return {
    deps,
    version: (projectId: string) => (indexes.get(projectId) ?? empty).version,
    snapshot: (projectId: string) => JSON.stringify(indexes.get(projectId) ?? empty),
    interleave: (work: () => Promise<void>) => void (beforeReplace = work),
  };
}

export { sha256 as hash };
