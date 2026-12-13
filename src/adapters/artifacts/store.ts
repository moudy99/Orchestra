import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, open, readFile, rename, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import type { Artifact, Blobs } from "../../application/save-artifact.ts";

const id = /^[A-Za-z0-9_-]{1,128}$/;
const filename = /^[a-z]{1,32}\.md$/;
export const reportFile = "report.json";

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
      throw new Error("Unsafe artifact location");
    const dir = resolve(base, ...parts);
    if (!dir.startsWith(base + sep)) throw new Error("Unsafe artifact location");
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
      if (!existsSync(dir)) return { status: "missing" };
      const structured = await read(join(dir, reportFile));
      const markdown = await read(join(dir, a.filename));
      if (structured === undefined || markdown === undefined) return { status: "conflict" };
      if (sha256(structured) !== a.structuredDigest || sha256(markdown) !== a.digest)
        return { status: "conflict" };
      return { status: "match", structured, markdown };
    },
    async save(a, files) {
      const dir = directory(a);
      const staging = dir + ".staging";
      await rm(staging, { recursive: true, force: true });
      await mkdir(dirname(dir), { recursive: true });
      await mkdir(staging);
      for (const [name, text] of [
        [reportFile, files.structured],
        [a.filename, files.markdown],
      ]) {
        const handle = await open(join(staging, name), "wx");
        try {
          await handle.writeFile(text, "utf8");
          await handle.sync();
        } finally {
          await handle.close();
        }
      }
      if (existsSync(dir)) return void (await rm(staging, { recursive: true, force: true }));
      await rename(staging, dir);
    },
  };
}
