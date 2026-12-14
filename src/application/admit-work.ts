import { BudgetError, usage, type Budget, type Visit } from "../domain/budget.ts";

export function admitWork(b: Budget, subject: Visit, now: number, action: "open" | "dispatch") {
  const { projectId, runId, visitId } = subject;
  if (b.projectId !== projectId || b.runId !== runId) throw new BudgetError("Wrong budget scope");
  const view = usage(b, visitId, now);
  const exists = b.visits.includes(visitId);
  const result = { projectId, runId, visitId, ...view };
  if (!view.remainingRunMs) return { ...result, reason: "run-limit" } as const;
  if (!view.remainingStepMs) return { ...result, reason: "step-limit" } as const;
  if (!exists && !view.remainingVisits) return { ...result, reason: "visit-limit" } as const;
  if (action === "dispatch" && !exists) return { ...result, reason: "missing-visit" } as const;
  return { ...result, reason: undefined };
}

export function openVisit(budget: Budget, subject: Visit, now: number) {
  const { reason } = admitWork(budget, subject, now, "open");
  if (reason || budget.visits.includes(subject.visitId)) return { budget, reason };
  return { budget: { ...budget, visits: [...budget.visits, subject.visitId] }, reason };
}

export type LiveWork = {
  budget: Budget;
  now: number;
  // The run owner reserves the interval against this snapshot before dispatch.
  begin: (next: Budget) => boolean;
};

export function reserve(work: LiveWork, visit: Visit, attemptId: string) {
  const { budget, now } = work;
  const span = { visitId: visit.visitId, attemptId, start: now };
  if (budget.activeIntervals.some((i) => i.attemptId === attemptId)) return false;
  return work.begin({ ...budget, activeIntervals: [...budget.activeIntervals, span] });
}

export function closeAttempt(
  budget: Budget,
  subject: Visit,
  attemptId: string,
  now: number,
): Budget {
  // Validate scope and clock even when the limit was reached during execution.
  admitWork(budget, subject, now, "dispatch");
  const activeIntervals = budget.activeIntervals.map((span) => {
    if (span.visitId !== subject.visitId || span.attemptId !== attemptId || span.end !== undefined)
      return span;
    return { ...span, end: now };
  });
  return { ...budget, activeIntervals };
}
