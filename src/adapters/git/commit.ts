import type { ChangedPath } from "../../domain/change.ts";
import type { Commits } from "../../application/reconcile-write.ts";
import { git } from "./inspect.ts";

function changedPaths(raw: string): ChangedPath[] {
  const parts = raw.split("\0").filter(Boolean);
  const paths: ChangedPath[] = [];
  for (let index = 0; index + 1 < parts.length; index += 2) {
    const [, mode = "", , , status = ""] = (parts[index] ?? "").slice(1).split(" ");
    paths.push({ path: parts[index + 1] ?? "", status, mode });
  }
  return paths;
}

export const gitCommits: Commits = {
  async head(workspace) {
    const [sha = "", ...parents] = (
      await git(workspace, ["rev-list", "--parents", "-n", "1", "HEAD"])
    )
      .trim()
      .split(" ");
    const tree = (await git(workspace, ["rev-parse", "HEAD^{tree}"])).trim();
    return { sha, tree, parents };
  },
  async staged(workspace) {
    const raw = await git(workspace, ["diff", "--cached", "--raw", "-z", "--no-renames"]);
    const tree = (await git(workspace, ["write-tree"])).trim();
    return { tree, paths: changedPaths(raw) };
  },
  async commit(workspace, message) {
    await git(workspace, ["commit", "--quiet", "--cleanup=verbatim", "-m", message]);
  },
};
