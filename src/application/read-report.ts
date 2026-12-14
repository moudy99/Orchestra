import type { Destination } from "../domain/binding.ts";
import type { Artifact, Opened } from "./save-artifact.ts";

export type ReportContext = Readonly<{ projectId: string; actorId: string }>;
export type Producer = Readonly<{
  roleName: string;
  attemptId: string;
  revision: number;
  head: string;
  actualModel: Destination | "unknown";
}>;
export type ReportDeps = Readonly<{
  authorized: (ctx: ReportContext) => Promise<boolean>;
  artifact: (projectId: string, artifactId: string) => Promise<Artifact | undefined>;
  producer: (artifact: Artifact) => Promise<Producer | undefined>;
  open: (artifact: Artifact) => Promise<Opened>;
  hash: (text: string) => string;
}>;
export type ReportView =
  | Readonly<{
      availability: "verified";
      projectId: string;
      runId: string;
      artifactId: string;
      visitId: string;
      producerId: string;
      producer: Producer;
      kind: string;
      parentIds: readonly string[];
      head: string;
      digest: string;
      text: string;
    }>
  | Readonly<{ availability: "missing" | "changed" | "denied"; artifactId: string }>
  | Readonly<{ availability: "unavailable" }>;
export type ReportRef = Readonly<{ runId: string; artifactId: string }>;

export const maxTrace = 32;

async function verify(deps: ReportDeps, artifact: Artifact): Promise<ReportView> {
  const { artifactId } = artifact;
  let opened: Opened;
  try {
    opened = await deps.open(artifact);
  } catch {
    return { availability: "missing", artifactId };
  }
  if (opened.status !== "match")
    return { availability: opened.status === "missing" ? "missing" : "changed", artifactId };
  if (deps.hash(opened.markdown) !== artifact.digest)
    return { availability: "changed", artifactId };
  const producer = await deps.producer(artifact);
  if (!producer) return { availability: "missing", artifactId };
  return {
    availability: "verified",
    projectId: artifact.projectId,
    runId: artifact.runId,
    artifactId,
    visitId: artifact.visitId,
    producerId: artifact.assignmentId,
    producer: structuredClone(producer),
    kind: artifact.kind,
    parentIds: [...artifact.parentIds],
    head: producer.head,
    digest: artifact.digest,
    text: opened.markdown,
  };
}

export async function openReport(
  deps: ReportDeps,
  ctx: ReportContext,
  ref: ReportRef,
): Promise<ReportView> {
  if (!(await deps.authorized(ctx))) return { availability: "unavailable" };
  const artifact = await deps.artifact(ctx.projectId, ref.artifactId);
  if (!artifact || artifact.projectId !== ctx.projectId || artifact.runId !== ref.runId)
    return { availability: "missing", artifactId: ref.artifactId };
  return verify(deps, artifact);
}

export async function followParent(
  deps: ReportDeps,
  ctx: ReportContext,
  from: ReportView,
  parentId: string,
): Promise<ReportView> {
  if (from.availability !== "verified" || from.projectId !== ctx.projectId)
    return { availability: "unavailable" };
  if (!from.parentIds.includes(parentId)) return { availability: "denied", artifactId: parentId };
  return openReport(deps, ctx, { runId: from.runId, artifactId: parentId });
}

export async function traceReport(
  deps: ReportDeps,
  ctx: ReportContext,
  ref: ReportRef,
): Promise<readonly ReportView[]> {
  const first = await openReport(deps, ctx, ref);
  const trail: ReportView[] = [first];
  const queue: ReportView[] = [first];
  const seen = new Set([ref.artifactId]);
  for (let view = queue.shift(); view && trail.length < maxTrace; view = queue.shift()) {
    if (view.availability !== "verified") continue;
    for (const parentId of view.parentIds) {
      if (seen.has(parentId) || trail.length >= maxTrace) continue;
      seen.add(parentId);
      const parent = await followParent(deps, ctx, view, parentId);
      if (parent.availability === "unavailable") return [parent];
      trail.push(parent);
      queue.push(parent);
    }
  }
  return trail;
}
