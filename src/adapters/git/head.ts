import { execFileSync } from "node:child_process";

const sha = /^[0-9a-f]{40}$/;
const refName = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/;

export function resolveCommit(root: string, ref: string): string {
  if (!refName.test(ref) || ref.includes("..")) return "";
  try {
    const id = execFileSync(
      "git",
      ["rev-parse", "--verify", "--quiet", "--end-of-options", ref + "^{commit}"],
      { cwd: root, encoding: "utf8", windowsHide: true, timeout: 15_000, stdio: "pipe" },
    );
    return sha.test(id.trim()) ? id.trim() : "";
  } catch {
    return "";
  }
}
