import {
  checkHandoff,
  type Denial,
  type Grant,
  type Handoff,
  type Need,
  type Scope,
} from "../domain/handoff.ts";
import type { Artifact } from "./save-artifact.ts";

export type ReadResult =
  | Readonly<{ status: "ok"; markdown: string }>
  | Readonly<{ status: "outside" | "redirected" | "missing" | "integrity" }>;
export type HandoffEntry = Readonly<{
  projectId: string;
  grantId: string;
  assignmentId: string;
  artifactIds: readonly string[];
  outcome:
    | "granted"
    | Denial["reason"]
    | "destination-changed"
    | "read-failed"
    | Exclude<ReadResult["status"], "ok">;
  brokenId?: string;
}>;
export type HandoffDeps = Readonly<{
  grant: (projectId: string, grantId: string) => Grant | undefined;
  needs: (projectId: string, assignmentId: string) => readonly Need[];
  scope: (projectId: string, runId: string) => Scope | undefined;
  artifact: (projectId: string, artifactId: string) => Artifact | undefined;
  read: (artifact: Artifact) => Promise<ReadResult>;
  record: (entry: HandoffEntry) => void;
}>;
export type Evidence = Readonly<{ artifactId: string; kind: string; quoted: string }>;
export type HandoffRead =
  | Readonly<{ ok: true; handoff: Handoff; inputs: readonly Evidence[] }>
  | Readonly<{
      ok: false;
      outcome: Exclude<HandoffEntry["outcome"], "granted">;
      brokenId?: string;
    }>;

export async function readHandoff(
  deps: HandoffDeps,
  projectId: string,
  handoff: Handoff,
  destination: string,
): Promise<HandoffRead> {
  const { grantId, assignmentId, artifactIds } = handoff;
  const grant = deps.grant(projectId, grantId);
  const needs = grant ? deps.needs(projectId, grant.assignmentId) : [];
  const deny = (outcome: Exclude<HandoffEntry["outcome"], "granted">, brokenId?: string) => {
    const known =
      brokenId !== undefined &&
      (grant?.artifactIds.includes(brokenId) || needs.some((need) => need.kind === brokenId));
    const refusal = known ? { outcome, brokenId } : { outcome };
    deps.record({
      projectId,
      grantId: grant?.grantId ?? "",
      assignmentId: grant?.assignmentId ?? "",
      artifactIds: [],
      ...refusal,
    });
    return { ok: false, ...refusal } as const;
  };
  if (handoff.projectId !== projectId) return deny("no-grant");
  if (destination !== handoff.destination) return deny("destination-changed");
  const lookup = (id: string) => deps.artifact(projectId, id);
  const denied = checkHandoff(handoff, grant, needs, deps.scope(projectId, handoff.runId), lookup);
  if (denied) return deny(denied.reason, denied.brokenId);
  const inputs: Evidence[] = [];
  for (const [index, id] of artifactIds.entries()) {
    const artifact = lookup(id);
    if (!artifact) return deny("unknown-parent", id);
    const expected = handoff.parentDigests[index];
    if (
      artifact.projectId !== projectId ||
      artifact.runId !== handoff.runId ||
      expected?.id !== id ||
      expected.digest !== artifact.digest
    )
      return deny("parent-changed", id);
    let result: ReadResult;
    try {
      result = await deps.read(artifact);
    } catch {
      return deny("read-failed", id);
    }
    if (result.status !== "ok") return deny(result.status, id);
    inputs.push({ artifactId: id, kind: artifact.kind, quoted: result.markdown });
  }
  deps.record({ projectId, grantId, assignmentId, artifactIds, outcome: "granted" });
  return { ok: true, handoff, inputs };
}
