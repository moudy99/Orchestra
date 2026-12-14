import type { TeamPolicy } from "./team.ts";

export class BudgetError extends Error {}

export type Visit = Readonly<{ projectId: string; runId: string; visitId: string }>;
type Interval = Readonly<{ visitId: string; attemptId: string; start: number; end?: number }>;
export type Budget = Readonly<{
  projectId: string;
  runId: string;
  limits: Pick<TeamPolicy["limits"], "maxSteps" | "stepMinutes" | "runMinutes">;
  visits: readonly string[];
  activeIntervals: readonly Interval[];
}>;

// Activity closes before a human wait. Resuming adds a new span for the same attempt.
function elapsed(spans: readonly Interval[], now: number) {
  let through = 0;
  let total = 0;
  for (const { start, end = now } of [...spans].sort((a, b) => a.start - b.start)) {
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      end < start ||
      end > now
    )
      throw new BudgetError("Invalid clock interval");
    total += Math.max(0, end - Math.max(through, start));
    through = Math.max(through, end);
  }
  return total;
}

export function usage(b: Budget, visitId: string, now: number) {
  const visits = new Set(b.visits);
  const { maxSteps, stepMinutes, runMinutes } = b.limits;
  if (
    [maxSteps, stepMinutes, runMinutes].some((n) => !Number.isSafeInteger(n) || n <= 0) ||
    visits.size > maxSteps
  )
    throw new BudgetError("Invalid work limits");
  if (!Number.isSafeInteger(now) || now < 0) throw new BudgetError("Invalid clock");
  if (
    visits.size !== b.visits.length ||
    b.activeIntervals.some((span) => !visits.has(span.visitId))
  )
    throw new BudgetError("Invalid visit history");
  const runMs = elapsed(b.activeIntervals, now);
  const stepMs = elapsed(
    b.activeIntervals.filter((span) => span.visitId === visitId),
    now,
  );
  return {
    visitCount: visits.size,
    attemptCount: new Set(b.activeIntervals.map((span) => span.attemptId)).size,
    runMs,
    stepMs,
    remainingVisits: Math.max(0, b.limits.maxSteps - visits.size),
    remainingStepMs: Math.max(0, b.limits.stepMinutes * 60000 - stepMs),
    remainingRunMs: Math.max(0, b.limits.runMinutes * 60000 - runMs),
  };
}
