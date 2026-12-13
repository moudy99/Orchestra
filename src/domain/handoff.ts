import { firstDuplicate } from "./evidence.ts";

export type Grant = Readonly<{
  grantId: string;
  projectId: string;
  runId: string;
  assignmentId: string;
  artifactIds: readonly string[];
  destinations: readonly string[];
  revoked: boolean;
}>;
export type Linked = Readonly<{
  artifactId: string;
  projectId: string;
  runId: string;
  kind: string;
  digest: string;
}>;
export type Need = Readonly<{ kind: string; required: boolean }>;
export type Issue = Readonly<{ id: string; score: number }>;
export type Handoff = Readonly<{
  projectId: string;
  runId: string;
  assignmentId: string;
  grantId: string;
  destination: string;
  artifactIds: readonly string[];
  parentDigests: readonly Readonly<{ id: string; digest: string }>[];
  scopeDigest: string;
  requiredIssueIds: readonly string[];
  advisoryIssueIds: readonly string[];
}>;
export type Denial = Readonly<{
  ok: false;
  reason:
    | "no-grant"
    | "destination-denied"
    | "not-granted"
    | "unknown-parent"
    | "missing-parent"
    | "parent-changed"
    | "scope-changed";
  brokenId?: string;
}>;
export type Scope = Readonly<{
  scopeDigest: string;
  issues: readonly Issue[];
  fixAbove: number;
}>;
export type HandoffPlan = Readonly<{
  projectId: string;
  destination: string;
  grant: Grant | undefined;
  needs: readonly Need[];
  linked: (artifactId: string) => Linked | undefined;
  issues: readonly Issue[];
  fixAbove: number;
  scopeDigest: string;
}>;

function authorize(
  grant: Grant | undefined,
  projectId: string,
  destination: string,
): Denial | undefined {
  if (!grant || grant.revoked || grant.projectId !== projectId)
    return { ok: false, reason: "no-grant" };
  if (!grant.destinations.includes(destination)) return { ok: false, reason: "destination-denied" };
  if (firstDuplicate(grant.artifactIds) >= 0) return { ok: false, reason: "not-granted" };
  return undefined;
}

export function planHandoff(input: HandoffPlan): Readonly<{ ok: true; handoff: Handoff }> | Denial {
  const { grant, projectId, destination, needs } = input;
  const denied = authorize(grant, projectId, destination);
  if (denied || !grant) return denied ?? { ok: false, reason: "no-grant" };
  const selected: Linked[] = [];
  for (const id of grant.artifactIds) {
    const artifact = input.linked(id);
    if (!artifact) return { ok: false, reason: "unknown-parent", brokenId: id };
    if (artifact.projectId !== projectId || artifact.runId !== grant.runId)
      return { ok: false, reason: "not-granted", brokenId: id };
    if (needs.some((need) => need.kind === artifact.kind)) selected.push(artifact);
  }
  const missing = needs.find((n) => n.required && !selected.some((a) => a.kind === n.kind));
  if (missing) return { ok: false, reason: "missing-parent", brokenId: missing.kind };
  const handoff = {
    projectId,
    runId: grant.runId,
    assignmentId: grant.assignmentId,
    grantId: grant.grantId,
    destination,
    artifactIds: selected.map((a) => a.artifactId),
    parentDigests: selected.map((a) => ({ id: a.artifactId, digest: a.digest })),
    ...split(input),
  };
  return { ok: true, handoff };
}

function split(scope: Scope) {
  return {
    scopeDigest: scope.scopeDigest,
    requiredIssueIds: scope.issues.filter((i) => i.score > scope.fixAbove).map((i) => i.id),
    advisoryIssueIds: scope.issues.filter((i) => i.score <= scope.fixAbove).map((i) => i.id),
  };
}

export function checkHandoff(
  handoff: Handoff,
  grant: Grant | undefined,
  needs: readonly Need[],
  scope: Scope | undefined,
  linked: (artifactId: string) => Linked | undefined,
): Denial | undefined {
  const denied = authorize(grant, handoff.projectId, handoff.destination);
  if (denied || !grant) return denied ?? { ok: false, reason: "no-grant" };
  if (
    grant.grantId !== handoff.grantId ||
    grant.runId !== handoff.runId ||
    grant.assignmentId !== handoff.assignmentId ||
    handoff.parentDigests.length !== handoff.artifactIds.length ||
    firstDuplicate(handoff.artifactIds) >= 0
  )
    return { ok: false, reason: "not-granted" };
  for (const [index, id] of handoff.artifactIds.entries()) {
    if (!grant.artifactIds.includes(id)) return { ok: false, reason: "not-granted", brokenId: id };
    const artifact = linked(id);
    if (!artifact) return { ok: false, reason: "unknown-parent", brokenId: id };
    const expected = handoff.parentDigests[index];
    if (
      artifact.projectId !== handoff.projectId ||
      artifact.runId !== handoff.runId ||
      expected.id !== id ||
      expected.digest !== artifact.digest
    )
      return { ok: false, reason: "parent-changed", brokenId: id };
    if (!needs.some((need) => need.kind === artifact.kind))
      return { ok: false, reason: "not-granted", brokenId: id };
  }
  const expected = scope && split(scope);
  if (
    !expected ||
    expected.scopeDigest !== handoff.scopeDigest ||
    JSON.stringify(expected.requiredIssueIds) !== JSON.stringify(handoff.requiredIssueIds) ||
    JSON.stringify(expected.advisoryIssueIds) !== JSON.stringify(handoff.advisoryIssueIds)
  )
    return { ok: false, reason: "scope-changed" };
  const kinds = handoff.artifactIds.map((id) => linked(id)?.kind);
  const missing = needs.find((need) => need.required && !kinds.includes(need.kind));
  if (missing) return { ok: false, reason: "missing-parent", brokenId: missing.kind };
  return undefined;
}
