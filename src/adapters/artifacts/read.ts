import { lstat, open, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { ReadResult } from "../../application/read-handoff.ts";
import type { Artifact } from "../../application/save-artifact.ts";
import { artifactStore, reportFile, sha256, UnsafeLocation } from "./store.ts";

export function handoffReader(root: string): (artifact: Artifact) => Promise<ReadResult> {
  const base = resolve(root);
  const store = artifactStore(base);

  async function redirected(dir: string, file: string): Promise<boolean> {
    for (let path = file; path !== base; path = dirname(path))
      if ((await lstat(path)).isSymbolicLink()) return true;
    return !dir.startsWith(base);
  }

  async function readExact(dir: string, file: string): Promise<string | "redirected" | "missing"> {
    let handle;
    try {
      handle = await open(file, "r");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return "missing";
      throw error;
    }
    try {
      if (await redirected(dir, file)) return "redirected";
      const [opened, current] = await Promise.all([
        handle.stat({ bigint: true }),
        stat(file, { bigint: true }),
      ]);
      if (opened.ino !== current.ino || opened.dev !== current.dev) return "redirected";
      return await handle.readFile("utf8");
    } finally {
      await handle.close();
    }
  }

  return async (artifact) => {
    let dir: string;
    try {
      dir = store.directory(artifact);
    } catch (error) {
      if (error instanceof UnsafeLocation) return { status: "outside" };
      throw error;
    }
    const markdown = await readExact(dir, join(dir, artifact.filename));
    const structured = await readExact(dir, join(dir, reportFile));
    for (const value of [markdown, structured])
      if (value === "redirected" || value === "missing") return { status: value };
    if (sha256(markdown) !== artifact.digest || sha256(structured) !== artifact.structuredDigest)
      return { status: "integrity" };
    return { status: "ok", markdown };
  };
}
