import { maxPackageBytes } from "../../application/exchange-workflow.ts";
import type { LibraryIndex, LibraryStore } from "../../application/library.ts";
import { sha256 } from "../artifacts/store.ts";
import { decodeLibraryIndex } from "../contracts/library.ts";
import { indexFile, RefusedPath, unlinkedPath, type FileIo } from "./io.ts";

export const maxIndexBytes = 8 * 1024 * 1024;
const backup = ".bak";
const empty: LibraryIndex = { version: 0, entries: [], revisions: [] };

export class RefusedLibrary extends Error {}

function row({
  workflowId,
  revision,
  parent,
  name,
  executionDigest,
  document,
}: LibraryIndex["revisions"][number]) {
  return { workflowId, revision, parent, name, executionDigest, document };
}

function allRows(index: LibraryIndex) {
  return [...index.revisions.map(row), ...(index.quarantined ?? [])];
}

/**
 * The graph is never stored: it is rebuilt from the document on every read. A quarantined row is
 * written back exactly as it was read, so a write never deletes a revision it could not load.
 */
function stored(index: LibraryIndex) {
  return { version: index.version, entries: index.entries, revisions: allRows(index) };
}

function decode(text: string, hash: (value: string) => string) {
  if (Buffer.byteLength(text, "utf8") > maxIndexBytes)
    throw new RefusedLibrary("The library index is larger than 8 MiB");
  return decodeLibraryIndex(text, hash);
}

function unreadable(decoded: ReturnType<typeof decodeLibraryIndex>) {
  return new RefusedLibrary(
    "The library index cannot be read: " +
      (decoded.ok ? "" : decoded.diagnostics.map((d) => d.path + " " + d.message).join("; ")),
  );
}

/** The main file, then its backup when the main file no longer decodes. */
function loaded(folder: string, io: FileIo, hash: (value: string) => string) {
  const file = unlinkedPath(folder, indexFile(folder), io);
  if ((io.lstat(file)?.bytes ?? 0) > maxIndexBytes)
    throw new RefusedLibrary("The library index is larger than 8 MiB");
  const text = io.readText(file);
  if (text === undefined) return { file, index: empty };
  const decoded = decode(text, hash);
  if (decoded.ok) return { file, index: decoded.index };
  const earlier = io.readText(file + backup);
  const recovered = earlier === undefined ? undefined : decode(earlier, hash);
  if (recovered?.ok) return { file, index: { ...recovered.index, recovered: true } };
  throw unreadable(decoded);
}

function bounded(index: LibraryIndex) {
  for (const revision of index.revisions.map(row))
    if (Buffer.byteLength(JSON.stringify(revision.document), "utf8") > maxPackageBytes)
      throw new RefusedLibrary(
        "The document of " +
          revision.workflowId +
          " revision " +
          revision.revision +
          " exceeds 1 MiB",
      );
}

/**
 * One index file per user. `replace` compares the stored version, so a second writer that read an
 * older copy is refused instead of overwriting the first, and the swap itself is atomic.
 */
export function fileLibraryStore(
  folder: string,
  io: FileIo,
  hash: (value: string) => string = sha256,
): LibraryStore {
  return {
    read: async () => loaded(folder, io, hash).index,
    replace: async (_projectId, expectedVersion, next) => {
      const current = loaded(folder, io, hash);
      if (current.index.version !== expectedVersion) return false;
      bounded(next);
      const text = JSON.stringify(stored(next)) + "\n";
      if (Buffer.byteLength(text, "utf8") > maxIndexBytes)
        throw new RefusedLibrary("The library index would grow past 8 MiB");
      if (!current.index.recovered && io.exists(current.file))
        await io.copy(current.file, current.file + backup);
      await io.writeAtomic(current.file, text);
      // A second writer that slipped past the lease shows up here instead of as a silent loss.
      return io.readText(current.file) === text;
    },
  };
}

export { RefusedPath };
