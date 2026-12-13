import { lstat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { ReadResult } from "../../application/read-handoff.ts";
import type { Artifact } from "../../application/save-artifact.ts";
import { artifactStore, reportFile } from "./store.ts";

export function handoffReader(root: string): (artifact: Artifact) => Promise<ReadResult> {
  const base = resolve(root);
  const store = artifactStore(base);
  return async (artifact) => {
    let dir: string;
    try {
      dir = store.directory(artifact);
    } catch {
      return { status: "outside" };
    }
    const chain = [join(dir, artifact.filename), join(dir, reportFile)];
    for (let path = dir; path !== base; path = dirname(path)) chain.push(path);
    for (const path of chain) {
      try {
        if ((await lstat(path)).isSymbolicLink()) return { status: "redirected" };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return { status: "missing" };
        throw error;
      }
    }
    const opened = await store.open(artifact);
    if (opened.status === "match") return { status: "ok", markdown: opened.markdown };
    return { status: opened.status === "missing" ? "missing" : "integrity" };
  };
}
