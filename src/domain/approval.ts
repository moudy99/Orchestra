export type Context = Readonly<{ projectId: string; actorId: string }>;
export type Answer = Readonly<{
  requestId: string;
  runId: string;
  questionId: string;
  expectedVersion: number;
  draftDigest: string;
  choice: "approve" | "revise";
  feedback?: string;
}>;
export type Question = Readonly<{
  id: string;
  projectId: string;
  runId: string;
  ownerId: string;
  version: number;
  digest: string;
  open: boolean;
  unresolved: number;
}>;
export type Intent = Readonly<{ ok: true; next: "plan" | "interview"; operationKey: string }>;
export type Reply =
  | Intent
  | { ok: false; reason: "invalid-input" | "denied" | "stale" | "incomplete" | "key-conflict" };

export function decideAnswer(ctx: Context, q: Question | undefined, a: Answer): Reply {
  if (!q || q.projectId !== ctx.projectId || q.ownerId !== ctx.actorId || q.runId !== a.runId)
    return { ok: false, reason: "denied" };
  if (
    !q.open ||
    q.id !== a.questionId ||
    q.version !== a.expectedVersion ||
    q.digest !== a.draftDigest
  )
    return { ok: false, reason: "stale" };
  if (a.choice === "approve" && q.unresolved !== 0) return { ok: false, reason: "incomplete" };
  if (a.choice === "revise" && !a.feedback?.trim()) return { ok: false, reason: "incomplete" };
  const next = a.choice === "approve" ? "plan" : "interview";
  return { ok: true, next, operationKey: [q.runId, q.id, next].join("/") };
}
