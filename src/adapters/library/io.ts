import { isAbsolute, join, relative, sep } from "node:path";

export type FileStat = Readonly<{ link: boolean; directory: boolean; bytes: number }>;

/** The narrow file surface the library needs, so tests can drive it with temporary folders. */
export type FileIo = Readonly<{
  lstat: (path: string) => FileStat | undefined;
  exists: (path: string) => boolean;
  readText: (path: string) => string | undefined;
  copy: (from: string, to: string) => Promise<void>;
  writeAtomic: (path: string, text: string) => Promise<void>;
  list: (folder: string) => readonly string[];
}>;

export class RefusedPath extends Error {}

function components(root: string, target: string) {
  const local = relative(root, target);
  if (local.startsWith("..") || isAbsolute(local))
    throw new RefusedPath("Refusing a path outside " + root);
  return [
    root,
    ...local
      .split(sep)
      .filter(Boolean)
      .map((part) => join(root, part)),
  ];
}

/**
 * Every path a caller hands us is walked from its root and refused when any component is a link,
 * which covers a redirected library folder, a junction in the middle and a linked index file.
 */
export function unlinkedPath(root: string, target: string, io: FileIo) {
  for (const part of components(root, target))
    if (io.lstat(part)?.link) throw new RefusedPath("Refusing a redirected location: " + part);
  return target;
}

export function indexFile(folder: string) {
  return join(folder, "library.json");
}
