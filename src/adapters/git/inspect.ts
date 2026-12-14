import { execFile } from "node:child_process";
import { realpath } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

export class GitRefused extends Error {}

const sha = /^[0-9a-f]{40}$/;
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith("GIT_")),
);

export function git(cwd: string, args: readonly string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      "git",
      args,
      { cwd, env: { ...env, GIT_TERMINAL_PROMPT: "0" }, maxBuffer: 4_000_000, windowsHide: true },
      (error, stdout, stderr) =>
        error
          ? reject(new GitRefused("Git command failed", { cause: { code: error.code, stderr } }))
          : resolve(stdout),
    );
  });
}

export async function canonical(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if ((code !== "ENOENT" && code !== "ENOTDIR") || dirname(path) === path) throw error;
    return join(await canonical(dirname(path)), basename(path));
  }
}

export async function commitId(root: string, revision: string): Promise<string> {
  const id = (
    await git(root, ["rev-parse", "--verify", "--end-of-options", revision + "^{commit}"])
  )
    .trim()
    .toLowerCase();
  if (!sha.test(id)) throw new GitRefused("Ambiguous commit");
  return id;
}

export type Repository = Readonly<{ top: string; key: string }>;

export async function inspect(root: string): Promise<Repository> {
  const [top, common] = (
    await git(root, ["rev-parse", "--path-format=absolute", "--show-toplevel", "--git-common-dir"])
  )
    .trim()
    .split(/\r?\n/);
  if (!top || !common || (await realpath(top)) !== (await realpath(root)))
    throw new GitRefused("Redirected or ambiguous repository root");
  return { top: await realpath(top), key: await realpath(common) };
}
