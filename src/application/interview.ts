import type { Question } from "../domain/approval.ts";
import {
  checkDraft,
  compareDrafts,
  type Draft,
  type DraftChanges,
  type DraftProblem,
} from "../domain/requirements.ts";

export type Presented = Readonly<{ question: Question; draft: Draft; changes: DraftChanges }>;

// Serialize reads and writes together. An exception must roll back every change.
export type InterviewTransaction = {
  // The request owner recorded when the run started. Never taken from the caller.
  owner(projectId: string, runId: string): string | undefined;
  current(projectId: string, runId: string): Presented | undefined;
  answered(projectId: string, runId: string): readonly string[];
  // Close the previous question, withdraw any approval and present the new draft together.
  publish(next: Presented): void;
};
export type InterviewStore = { transact<T>(work: (tx: InterviewTransaction) => T): T };
export type Revision = Readonly<{
  projectId: string;
  runId: string;
  draft: Draft;
}>;
export type Published =
  | Readonly<{ ok: true; presented: Presented; replayed: boolean }>
  | Readonly<{ ok: false; reason: DraftProblem | "denied" }>;

export function publishDraft(
  store: InterviewStore,
  revision: Revision,
  digest: (draft: Draft) => string,
): Published {
  const { projectId, runId, draft } = revision;
  return store.transact<Published>((tx) => {
    const ownerId = tx.owner(projectId, runId);
    const prior = tx.current(projectId, runId);
    if (!ownerId || (prior && prior.question.ownerId !== ownerId))
      return { ok: false, reason: "denied" };
    const draftDigest = digest(draft);
    if (prior?.question.digest === draftDigest)
      return { ok: true, presented: prior, replayed: true };
    if (prior?.draft.draftId === draft.draftId) return { ok: false, reason: "invalid-draft" };
    const problem = checkDraft(draft, tx.answered(projectId, runId));
    if (problem) return { ok: false, reason: problem };
    const presented: Presented = {
      draft,
      changes: compareDrafts(prior?.draft, draft),
      question: {
        id: "approve-" + draft.draftId,
        projectId,
        runId,
        ownerId,
        version: (prior?.question.version ?? 0) + 1,
        digest: draftDigest,
        open: true,
        unresolved: draft.unresolved.length,
      },
    };
    tx.publish(presented);
    return { ok: true, presented, replayed: false };
  });
}
