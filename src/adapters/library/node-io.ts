import { randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeSync,
} from "node:fs";
import { dirname } from "node:path";
import type { FileIo } from "./io.ts";

/** The library's file port on a real disk. The write is a temp file, a flush, then a rename. */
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
    const handle = openSync(temporary, "w");
    try {
      writeSync(handle, text);
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
    renameSync(temporary, path);
  },
  list: (folder) => {
    try {
      return readdirSync(folder);
    } catch {
      return [];
    }
  },
};
