import type { Delivery, Subject, Verdict as Correlation } from "./correlation.ts";
import type { Report } from "./evidence.ts";

type Intent = Readonly<{ id: string; kind: string }>;

export type Staged =
  | Readonly<{ ok: true; artifactId: string; digest: string; reportDigest: string }>
  | Readonly<{ ok: false; reason: string }>;
export type Eligibility = Readonly<{
  barrierOpen: boolean;
  state: Readonly<{ cursor: string; version: number }> | undefined;
  operation: Readonly<{ operationKey: string; attemptId?: string; status: string }> | undefined;
  head: string | undefined;
  subject: Readonly<{ attemptId: string; head: string }>;
  staged: Staged | undefined;
  deliveryDigest: string;
  route: Readonly<{ to: string; intents: readonly Intent[] }> | undefined;
}>;
export type Verdict =
  | Readonly<{ ok: true; to: string; intents: readonly Intent[] }>
  | Readonly<{
      ok: false;
      reason:
        | "cancelled"
        | "not-found"
        | "attempt-mismatch"
        | "stale-head"
        | "missing-evidence"
        | "stage-failed"
        | "evidence-mismatch"
        | "no-route";
    }>;

export function evaluateSettlement(input: Eligibility): Verdict {
  if (!input.barrierOpen) return { ok: false, reason: "cancelled" };
  if (!input.state || !input.operation) return { ok: false, reason: "not-found" };
  if (
    input.operation.attemptId !== input.subject.attemptId ||
    input.operation.status !== "acknowledged"
  )
    return { ok: false, reason: "attempt-mismatch" };
  if (input.head !== input.subject.head) return { ok: false, reason: "stale-head" };
  if (!input.staged?.ok)
    return {
      ok: false,
      reason: input.staged?.reason === "stage-failed" ? "stage-failed" : "missing-evidence",
    };
  if (input.staged.reportDigest !== input.deliveryDigest)
    return { ok: false, reason: "evidence-mismatch" };
  if (!input.route) return { ok: false, reason: "no-route" };
  return { ok: true, to: input.route.to, intents: input.route.intents };
}

export type QuarantineReason = Exclude<Verdict, { ok: true }>["reason"];
export type Settlement = Readonly<{
  projectId: string;
  runId: string;
  operationKey: string;
  attemptId: string;
  sourceId: string;
  sourceEventId: string;
  eventDigest: string;
  expectedVersion: number;
  artifactIds: readonly string[];
  outcome: "settled";
}>;
export type Settled =
  | Readonly<{ kind: "settled"; settlement: Settlement; replayed: boolean }>
  | Readonly<{ kind: "quarantined"; reason: QuarantineReason }>
  | Readonly<{
      kind: "refused";
      status: Correlation["status"];
      disposition: Correlation["disposition"];
    }>
  | Readonly<{ kind: "conflict" }>;
export type Attributed = Readonly<{ subject: Subject; report: Report }>;

export function attributable(classified: Correlation, delivery: Delivery): Attributed | Settled {
  const { status, disposition } = classified;
  if (status === "conflict" || disposition.kind !== "current" || !delivery.report.ok)
    return { kind: "refused", status, disposition };
  return { subject: disposition.subject, report: delivery.report.report };
}

export function replaySettlement(prior: Settlement, delivery: Delivery): Settled {
  return prior.eventDigest === delivery.digest
    ? { kind: "settled", settlement: prior, replayed: true }
    : { kind: "conflict" };
}
