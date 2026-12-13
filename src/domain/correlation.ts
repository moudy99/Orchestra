import type { Report } from "./evidence.ts";

type Artifact = Report["parentDigests"][number];

export type Dispatch = Readonly<{
  projectId: string;
  sourceId: string;
  externalRef: string;
  runId: string;
  visitId: string;
  assignmentId: string;
  attemptId: string;
  head: string;
  parentDigests: readonly Artifact[];
  active: boolean;
}>;
export type Delivery = Readonly<{
  sourceId: string;
  eventId: string;
  externalRef: string;
  digest: string;
  report: Readonly<{ ok: true; report: Report } | { ok: false; path: string }>;
}>;
export type Subject = Readonly<{
  runId: string;
  visitId: string;
  assignmentId: string;
  attemptId: string;
  head: string;
}>;
export type Disposition = Readonly<
  | { kind: "current"; subject: Subject }
  | { kind: "stale"; subject: Subject; reason: "superseded" | "head" | "parents" }
  | { kind: "unattributed" }
  | { kind: "invalid"; path: string }
>;
export type Prior = Readonly<{ digest: string; disposition: Disposition }>;
export type Verdict = Readonly<{
  status: "new" | "duplicate" | "conflict";
  disposition: Disposition;
}>;

export function correlate(
  prior: Prior | undefined,
  dispatch: Dispatch | undefined,
  delivery: Delivery,
): Verdict {
  if (prior)
    return {
      status: prior.digest === delivery.digest ? "duplicate" : "conflict",
      disposition: prior.disposition,
    };
  return { status: "new", disposition: attribute(dispatch, delivery) };
}

function attribute(dispatch: Dispatch | undefined, delivery: Delivery): Disposition {
  if (!delivery.report.ok) return { kind: "invalid", path: delivery.report.path };
  const report = delivery.report.report;
  if (
    !dispatch ||
    dispatch.sourceId !== delivery.sourceId ||
    dispatch.externalRef !== delivery.externalRef ||
    report.eventId !== delivery.eventId ||
    report.runId !== dispatch.runId ||
    report.visitId !== dispatch.visitId ||
    report.assignmentId !== dispatch.assignmentId ||
    report.attemptId !== dispatch.attemptId
  )
    return { kind: "unattributed" };
  const { runId, visitId, assignmentId, attemptId, head } = report;
  const subject = { runId, visitId, assignmentId, attemptId, head };
  if (!dispatch.active) return { kind: "stale", subject, reason: "superseded" };
  if (head !== dispatch.head) return { kind: "stale", subject, reason: "head" };
  if (!sameArtifacts(report.parentDigests, dispatch.parentDigests))
    return { kind: "stale", subject, reason: "parents" };
  return { kind: "current", subject };
}

function sameArtifacts(a: readonly Artifact[], b: readonly Artifact[]): boolean {
  return a.length === b.length && a.every((x, i) => x.id === b[i].id && x.digest === b[i].digest);
}
