type Intent = Readonly<{ id: string; kind: string }>;

export type Staged =
  | Readonly<{ ok: true; artifactId: string; digest: string }>
  | Readonly<{ ok: false; reason: string }>;
export type Eligibility = Readonly<{
  barrierOpen: boolean;
  state: Readonly<{ cursor: string; version: number }> | undefined;
  operation: Readonly<{ operationKey: string; attemptId?: string; status: string }> | undefined;
  head: string | undefined;
  subject: Readonly<{ attemptId: string; head: string }>;
  staged: Staged | undefined;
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
  if (!input.route) return { ok: false, reason: "no-route" };
  return { ok: true, to: input.route.to, intents: input.route.intents };
}
