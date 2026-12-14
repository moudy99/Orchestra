import { access, readdir, stat } from "node:fs/promises";
import { dirname } from "node:path";
import type { Worktree, Worktrees } from "../../application/prepare-workspace.ts";
import { canonical, commitId, git, GitRefused, inspect } from "./inspect.ts";

async function list(top: string): Promise<Worktree[]> {
  const records = (await git(top, ["worktree", "list", "--porcelain", "-z"])).split("\0\0");
  const entries: Worktree[] = [];
  for (const record of records) {
    const fields = new Map(
      record
        .split("\0")
        .filter(Boolean)
        .map((field) => [field.split(" ")[0], field.slice(field.indexOf(" ") + 1)] as const),
    );
    const path = fields.get("worktree");
    if (!path) continue;
    const real = await canonical(path).catch(() => path);
    entries.push({
      path: real,
      head: fields.get("HEAD") ?? "",
      branch: fields.get("branch") ?? "",
      missing: fields.has("prunable"),
    });
  }
  return entries;
}

async function occupied(path: string, leaf = true): Promise<boolean> {
  const found = await stat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return undefined;
    throw error;
  });
  if (!found) return dirname(path) !== path && occupied(dirname(path), false);
  if (!found.isDirectory()) return true;
  return leaf && (await readdir(path)).length > 0;
}

export const gitWorktrees: Worktrees = {
  inspect,
  canonical,
  commitId,
  list,
  async create(top, path, branch, base) {
    if (await occupied(path)) return false;
    const kept = await git(top, ["show-ref", "--verify", "--quiet", "refs/heads/" + branch]).then(
      () => true,
      () => false,
    );
    const args = kept
      ? ["--end-of-options", path, branch]
      : ["-b", branch, "--end-of-options", path, base];
    await git(top, ["worktree", "add", ...args]);
    return true;
  },
  async clean(path) {
    const missing = await access(path).then(
      () => false,
      (error: NodeJS.ErrnoException) => error.code === "ENOENT",
    );
    if (missing) return true;
    return (
      (await git(path, ["status", "--porcelain", "--untracked-files=all", "--ignored"])).trim() ===
      ""
    );
  },
  async remove(top, path) {
    await git(top, ["worktree", "remove", "--end-of-options", path]);
  },
};

export { GitRefused };
