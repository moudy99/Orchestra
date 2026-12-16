import { isAbsolute, join, relative, sep } from "node:path";

export type FileStat = Readonly<{ link: boolean; directory: boolean; bytes: number }>;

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
  const parts = local.split(sep).filter(Boolean);
  return parts.reduce((seen, part) => [...seen, join(seen[seen.length - 1], part)], [root]);
}

export function unlinkedPath(root: string, target: string, io: FileIo) {
  for (const part of components(root, target))
    if (io.lstat(part)?.link) throw new RefusedPath("Refusing a redirected location: " + part);
  return target;
}

export function indexFile(folder: string) {
  return join(folder, "library.json");
}
