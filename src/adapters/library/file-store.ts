import { sha256 } from "../artifacts/store.ts";
import { decodeLibraryIndex } from "../contracts/library.ts";
import type { LibraryIndex, LibraryStore } from "../../application/library.ts";
import { indexFile, RefusedPath, unlinkedPath, type FileIo } from "./io.ts";

export const maxIndexBytes = 8 * 1024 * 1024;
const empty: LibraryIndex = { version: 0, entries: [], revisions: [] };

export class RefusedLibrary extends Error {}

function stored(index: LibraryIndex) {
  return {
    version: index.version,
    entries: index.entries,
    revisions: index.revisions.map(({ workflowId, revision, parent, name, executionDigest }) => ({
      workflowId,
      revision,
      parent,
      name,
      executionDigest,
      document: documentOf(index, workflowId, revision),
    })),
  };
}

function documentOf(index: LibraryIndex, workflowId: string, revision: number) {
  const found = index.revisions.find((r) => r.workflowId === workflowId && r.revision === revision);
  if (!found) throw new RefusedLibrary("A revision disappeared while it was being written");
  return found.document;
}

function loaded(folder: string, io: FileIo) {
  const file = unlinkedPath(folder, indexFile(folder), io);
  const text = io.readText(file);
  if (text === undefined) return { file, index: empty };
  if (Buffer.byteLength(text, "utf8") > maxIndexBytes)
    throw new RefusedLibrary("The library index is larger than 8 MiB");
  const decoded = decodeLibraryIndex(text, sha256);
  if (!decoded.ok)
    throw new RefusedLibrary(
      "The library index cannot be read: " +
        decoded.diagnostics.map((d) => d.path + " " + d.message).join("; "),
    );
  return { file, index: decoded.index };
}

/**
 * One index file per user. `replace` compares the stored version, so a second writer that read an
 * older copy is refused instead of overwriting the first, and the swap itself is atomic.
 */
export function fileLibraryStore(folder: string, io: FileIo): LibraryStore {
  return {
    read: async () => loaded(folder, io).index,
    replace: async (_projectId, expectedVersion, next) => {
      const current = loaded(folder, io);
      if (current.index.version !== expectedVersion) return false;
      const text = JSON.stringify(stored(next)) + "\n";
      if (Buffer.byteLength(text, "utf8") > maxIndexBytes)
        throw new RefusedLibrary("The library index would grow past 8 MiB");
      await io.writeAtomic(current.file, text);
      return true;
    },
  };
}

export { RefusedPath };
