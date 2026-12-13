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

  async function read(path: string): Promise<string | undefined> {
    try {
      return await readFile(path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw error;
    }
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
      const entries = [
        [reportFile, files.structured, a.structuredDigest],
        [a.filename, files.markdown, a.digest],
      ] as const;
      if (entries.some(([, text, digest]) => sha256(text) !== digest)) return "integrity";
      const staging = dir + ".staging-" + randomUUID();
      try {
        await mkdir(staging, { recursive: true });
      } catch (error) {
        if (blocked(error)) return "conflict";
        throw error;
      }
      try {
        for (const [name, text] of entries) {
          const handle = await open(join(staging, name), "wx");
          try {
            await handle.writeFile(text, "utf8");
            await handle.sync();
          } finally {
            await handle.close();
          }
        }
        for (const [name, , digest] of entries)
          if (sha256(await readFile(join(staging, name), "utf8")) !== digest) return "integrity";
        try {
          await mkdir(dir, { recursive: true });
        } catch (error) {
          if (blocked(error)) return "conflict";
          throw error;
        }
        for (const [name, , digest] of entries) {
          try {
            await link(join(staging, name), join(dir, name));
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
            if (sha256((await read(join(dir, name))) ?? "") !== digest) return "conflict";
          }
        }
        return "saved";
      } finally {
        await rm(staging, { recursive: true, force: true });
      }
    },
  };
}
