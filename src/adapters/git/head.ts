import { execFileSync } from "node:child_process";

const sha = /^[0-9a-f]{40}$/;
const refName = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/;

function git(root: string, args: readonly string[]) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
    timeout: 15_000,
    stdio: "pipe",
  });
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
