import { randomUUID } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from "node:fs";
import { dirname } from "node:path";
import type { FileIo } from "./io.ts";

function flushFolder(folder: string) {
  try {
    const handle = openSync(folder, "r");
    try {
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
  } catch {
    // A directory cannot be opened for flushing on Windows. The rename is already durable there.
  }
}

/** The library's file port on a real disk: a temp file, a flush, a backup, then a rename. */
export const nodeFileIo: FileIo = {
  lstat: (path) => {
    const found = lstatSync(path, { throwIfNoEntry: false });
    if (!found) return undefined;
    return { link: found.isSymbolicLink(), directory: found.isDirectory(), bytes: found.size };
  },
  exists: (path) => existsSync(path),
  readText: (path) => {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return undefined;
    }
  },
  writeAtomic: async (path, text) => {
    mkdirSync(dirname(path), { recursive: true });
    const temporary = path + ".tmp-" + process.pid + "-" + randomUUID();
    try {
      const handle = openSync(temporary, "w");
      try {
        writeSync(handle, text);
        fsyncSync(handle);
      } finally {
        closeSync(handle);
      }
      renameSync(temporary, path);
      flushFolder(dirname(path));
    } catch (error) {
      rmSync(temporary, { force: true });
      throw error;
    }
  },
  copy: async (from, to) => {
    copyFileSync(from, to);
  },
  list: (folder) => {
    try {
      return readdirSync(folder);
    } catch {
      return [];
    }
  },
};
