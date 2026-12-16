import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const sha = /^[0-9a-f]{40}$/;
const refName = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/;

function git(root: string, args: readonly string[], input?: string) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
    timeout: 15_000,
    stdio: "pipe",
    maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
    ...(input === undefined ? {} : { input }),
  });
}

function attempt(root: string, args: readonly string[], input?: string) {
  try {
    return git(root, args, input);
  } catch {
    return "unreadable";
  }
}

const headArgs = ["rev-parse", "HEAD", "--symbolic-full-name", "HEAD"];
const statusArgs = ["status", "--porcelain=v2", "--untracked-files=all", "-z"];
const diffArgs = ["diff", "HEAD", "--binary", "--no-ext-diff", "--no-textconv"];

function untrackedHashes(root: string) {
  const listed = attempt(root, ["ls-files", "--others", "--exclude-standard", "-z"]);
  const paths = listed.split("\0").filter(Boolean);
  return paths.length
    ? attempt(root, ["hash-object", "--no-filters", "--stdin-paths"], paths.join("\n"))
    : "";
}

export function workingState(root: string): string {
  const hash = createHash("sha256");
  const parts = [headArgs, statusArgs, diffArgs].map((args) => attempt(root, args));
  for (const part of [...parts, untrackedHashes(root)]) hash.update(part).update("\0");
  return hash.digest("hex");
}

export function insideRepository(root: string): boolean {
  let folder = resolve(root);
  while (!existsSync(join(folder, ".git"))) {
    if (dirname(folder) === folder) return false;
    folder = dirname(folder);
  }
  return true;
}

function safe(ref: string) {
  return refName.test(ref) && !ref.includes("..");
}

export function resolveCommit(root: string, ref: string): string {
  if (!safe(ref)) return "";
  try {
    const id = git(root, [
      "rev-parse",
      "--verify",
      "--quiet",
      "--end-of-options",
      ref + "^{commit}",
    ]);
    return sha.test(id.trim()) ? id.trim() : "";
  } catch {
    return "";
  }
}

export function containsCommit(root: string, ancestor: string, ref: string): boolean {
  if (!sha.test(ancestor) || !safe(ref)) return false;
  try {
    git(root, ["merge-base", "--is-ancestor", ancestor, ref]);
    return true;
  } catch {
    return false;
  }
}
