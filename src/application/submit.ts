import type { InputRef, StartCommand, StartContext, Started } from "./start.ts";

export type ComposerDraft = Readonly<{
  generation: number;
  text: string;
  attachments: readonly InputRef[];
}>;
export type Submission = Readonly<{
  projectId: string;
  threadId: string;
  workflowId: string;
  workflowRevision: number;
  draftGeneration: number;
  requestId: string;
  text: string;
  attachmentRefs: readonly InputRef[];
  consentRef: string;
  expectedHead: string;
}>;
export type LiveScope = Readonly<{
  projectId: string;
  threadId: string;
  workflowId?: string;
  revision?: number;
}>;
export type Preflight = Readonly<{ ok: true }> | Readonly<{ ok: false; reason: string }>;
export type StartLookup = Readonly<{ status: "found"; runId: string } | { status: string }>;
export type SubmitDeps = Readonly<{
  newRequestId: () => string;
  head: (projectId: string) => string;
  scope: () => LiveScope;
  preflight: (submission: Submission) => Promise<Preflight>;
  digest: (submission: Submission) => string;
  start: (ctx: StartContext, command: StartCommand, digest: string) => Promise<Started>;
  lookup: (ctx: StartContext, requestId: string) => Promise<StartLookup>;
}>;
export type SubmitOutcome =
  | Readonly<{ status: "accepted"; requestId: string; runId: string }>
  | Readonly<{ status: "refused"; requestId: string; reason: string }>
  | Readonly<{ status: "unknown"; requestId: string }>;
export type Selected = Readonly<{
  threadId: string;
  workflowId: string;
  revision: number;
  consentRef: string;
}>;

export function prepareSubmission(
  deps: Pick<SubmitDeps, "newRequestId" | "head">,
  ctx: StartContext,
  selected: Selected,
  draft: ComposerDraft,
): Submission {
  return structuredClone({
    projectId: ctx.projectId,
    threadId: selected.threadId,
    workflowId: selected.workflowId,
    workflowRevision: selected.revision,
    draftGeneration: draft.generation,
    requestId: deps.newRequestId(),
    text: draft.text,
    attachmentRefs: draft.attachments,
    consentRef: selected.consentRef,
    expectedHead: deps.head(ctx.projectId),
  });
}

function sameScope(live: LiveScope, submission: Submission) {
  return (
    live.projectId === submission.projectId &&
    live.threadId === submission.threadId &&
    live.workflowId === submission.workflowId &&
    live.revision === submission.workflowRevision
  );
}

async function byReceipt(
  deps: SubmitDeps,
  ctx: StartContext,
  requestId: string,
): Promise<SubmitOutcome> {
  try {
    const found = await deps.lookup(ctx, requestId);
    return "runId" in found
      ? { status: "accepted", requestId, runId: found.runId }
      : { status: "unknown", requestId };
  } catch {
    return { status: "unknown", requestId };
  }
}

export async function submitRequest(
  deps: SubmitDeps,
  ctx: StartContext,
  submission: Submission,
): Promise<SubmitOutcome> {
  const { requestId } = submission;
  const refuse = (reason: string) => ({ status: "refused", requestId, reason }) as const;
  if (ctx.projectId !== submission.projectId) return refuse("wrong-project");
  const checked = await deps.preflight(submission);
  if (!sameScope(deps.scope(), submission)) return refuse("context-changed");
  if (!checked.ok) return refuse(checked.reason);
  const command: StartCommand = {
    requestId,
    threadId: submission.threadId,
    workflowId: submission.workflowId,
    revision: submission.workflowRevision,
    expectedHead: submission.expectedHead,
    inputRefs: submission.attachmentRefs,
  };
  let started: Started;
  try {
    started = await deps.start(ctx, command, deps.digest(submission));
  } catch {
    return byReceipt(deps, ctx, requestId);
  }
  return started.ok
    ? { status: "accepted", requestId, runId: started.run.runId }
    : refuse(started.reason);
}

export function clearAccepted(
  draft: ComposerDraft,
  submission: Submission,
  outcome: SubmitOutcome,
): ComposerDraft {
  const matches =
    outcome.status === "accepted" &&
    outcome.requestId === submission.requestId &&
    draft.generation === submission.draftGeneration;
  return matches ? { generation: draft.generation + 1, text: "", attachments: [] } : draft;
}
