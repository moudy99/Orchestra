import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { link, mkdir, open, readFile, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import type { Artifact, Blobs } from "../../application/save-artifact.ts";

const id = /^[A-Za-z0-9_-]{1,128}$/;
const filename = /^[a-z]{1,32}\.md$/;
export const reportFile = "report.json";

export class UnsafeLocation extends Error {
  constructor() {
    super("Unsafe artifact location");
  }
}

function blocked(error: unknown): boolean {
  return ["EEXIST", "EISDIR", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "");
}

export function sha256(text: string): string {
  return "sha256:" + createHash("sha256").update(text, "utf8").digest("hex");
}

type Entry = readonly [name: string, text: string, digest: string];
type Published = "saved" | "integrity" | "conflict";

async function read(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

async function makeDirectory(dir: string): Promise<boolean> {
  try {
    await mkdir(dir, { recursive: true });
    return true;
  } catch (error) {
    if (blocked(error)) return false;
    throw error;
  }
}

async function writeDurably(path: string, text: string): Promise<void> {
  const handle = await open(path, "wx");
  try {
    await handle.writeFile(text, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
}

async function linkOnce(source: string, target: string, digest: string): Promise<boolean> {
  try {
    await link(source, target);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    return sha256((await read(target)) ?? "") === digest;
  }
}

async function publish(
  staging: string,
  dir: string,
  entries: readonly Entry[],
): Promise<Published> {
  for (const [name, text] of entries) await writeDurably(join(staging, name), text);
  for (const [name, , digest] of entries)
    if (sha256(await readFile(join(staging, name), "utf8")) !== digest) return "integrity";
  if (!(await makeDirectory(dir))) return "conflict";
  for (const [name, , digest] of entries)
    if (!(await linkOnce(join(staging, name), join(dir, name), digest))) return "conflict";
  return "saved";
}

export function artifactStore(root: string): Blobs & { directory(artifact: Artifact): string } {
  const base = resolve(root);
  for (let dir = base; ; dir = dirname(dir)) {
    if (existsSync(join(dir, ".git"))) throw new Error("Artifact root must be outside Git");
    if (dirname(dir) === dir) break;
  }

  function directory(a: Artifact): string {
    const parts = [a.projectId, a.runId, a.visitId, a.artifactId];
    if (!parts.every((part) => id.test(part)) || !filename.test(a.filename))
      throw new UnsafeLocation();
    const dir = resolve(base, ...parts);
    if (!dir.startsWith(base + sep)) throw new UnsafeLocation();
    return dir;
  }

  return {
    directory,
    async open(a) {
      const dir = directory(a);
      let structured: string | undefined;
      let markdown: string | undefined;
      try {
        structured = await read(join(dir, reportFile));
        markdown = await read(join(dir, a.filename));
      } catch (error) {
        if (blocked(error)) return { status: "conflict" };
        throw error;
      }
      if (
        (structured !== undefined && sha256(structured) !== a.structuredDigest) ||
        (markdown !== undefined && sha256(markdown) !== a.digest)
      )
        return { status: "conflict" };
      if (structured === undefined || markdown === undefined) return { status: "missing" };
      return { status: "match", structured, markdown };
    },
    async save(a, files) {
      const dir = directory(a);
      const entries: readonly Entry[] = [
        [reportFile, files.structured, a.structuredDigest],
        [a.filename, files.markdown, a.digest],
      ];
      if (entries.some(([, text, digest]) => sha256(text) !== digest)) return "integrity";
      const staging = dir + ".staging-" + randomUUID();
      if (!(await makeDirectory(staging))) return "conflict";
      try {
        return await publish(staging, dir, entries);
      } finally {
        await rm(staging, { recursive: true, force: true });
      }
    },
  };
}
