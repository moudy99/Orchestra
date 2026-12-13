import { correlate } from "../domain/correlation.ts";
import type { Delivery, Dispatch, Prior, Subject, Verdict } from "../domain/correlation.ts";
import type { Report } from "../domain/evidence.ts";

export type ClassifyTransaction = {
  disposition(projectId: string, sourceId: string, eventId: string): Prior | undefined;
  dispatch(projectId: string, sourceId: string, externalRef: string): Dispatch | undefined;
  record(projectId: string, sourceId: string, eventId: string, prior: Prior): void;
};
export type Proposal = Readonly<{ subject: Subject; report: Report; modelVerified: false }>;
export type Classification = Verdict & Readonly<{ proposal?: Proposal }>;

export function classifyResult(
  tx: ClassifyTransaction,
  projectId: string,
  delivery: Delivery,
): Classification {
  const { sourceId, eventId, externalRef } = delivery;
  const prior = tx.disposition(projectId, sourceId, eventId);
  const dispatch = prior ? undefined : tx.dispatch(projectId, sourceId, externalRef);
  const verdict = correlate(prior, dispatch, delivery);
  if (verdict.status !== "new") return verdict;
  if (!dispatch || verdict.disposition.kind === "unattributed") return verdict;
  tx.record(projectId, sourceId, eventId, {
    digest: delivery.digest,
    disposition: verdict.disposition,
  });
  if (verdict.disposition.kind !== "current" || !delivery.report.ok) return verdict;
  const proposal = {
    subject: verdict.disposition.subject,
    report: delivery.report.report,
    modelVerified: false,
  } as const;
  return { ...verdict, proposal };
}
