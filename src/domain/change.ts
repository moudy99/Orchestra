export type ChangedPath = Readonly<{ path: string; status: string; mode: string }>;
export type CheckRun = Readonly<{ tool: string; passed: boolean }>;
export type Change = Readonly<{
  parentTree: string;
  proposedTree: string;
  paths: readonly ChangedPath[];
  checks: readonly CheckRun[];
}>;
export type ChangePolicy = Readonly<{
  allowedPaths: readonly string[];
  deletions: readonly string[];
  approvedTools: readonly string[];
}>;
export type ChangeProblem = Readonly<{
  ok: false;
  reason:
    | "unchanged"
    | "secret"
    | "unsafe-mode"
    | "unexpected-path"
    | "unexpected-deletion"
    | "unapproved-tool"
    | "unchecked";
  path?: string;
}>;

const secret =
  /(^|\/)(\.env(\.[^/]*)?|\.npmrc|\.pypirc|\.git-credentials|id_(rsa|ecdsa|ed25519)[^/]*|[^/]*\.(pem|key|pfx|p12))$/i;
const unsafeModes = new Set(["120000", "160000"]);

const within = (path: string, allowed: readonly string[]) =>
  allowed.some((entry) => path === entry || path.startsWith(entry.replace(/\/?$/, "/")));

function pathProblem(changed: ChangedPath, policy: ChangePolicy): ChangeProblem | undefined {
  const { path } = changed;
  if (secret.test(path)) return { ok: false, reason: "secret", path };
  if (unsafeModes.has(changed.mode)) return { ok: false, reason: "unsafe-mode", path };
  if (!within(path, policy.allowedPaths)) return { ok: false, reason: "unexpected-path", path };
  if (changed.status === "D" && !policy.deletions.includes(path))
    return { ok: false, reason: "unexpected-deletion", path };
  return undefined;
}

export function checkChange(
  change: Change,
  policy: ChangePolicy,
): ChangeProblem | Readonly<{ ok: true }> {
  if (change.proposedTree === change.parentTree || !change.paths.length)
    return { ok: false, reason: "unchanged" };
  for (const changed of change.paths) {
    const problem = pathProblem(changed, policy);
    if (problem) return problem;
  }
  if (!change.checks.length || change.checks.some((check) => !check.passed))
    return { ok: false, reason: "unchecked" };
  if (change.checks.some((check) => !policy.approvedTools.includes(check.tool)))
    return { ok: false, reason: "unapproved-tool" };
  return { ok: true };
}
