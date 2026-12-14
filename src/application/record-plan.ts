import {
  checkPlan,
  type CheckedPlan,
  type Plan,
  type PlanProblem,
  type PlanScope,
} from "../domain/plan.ts";

function samePlan(a: Plan, b: Plan): boolean {
  const view = (plan: Plan) =>
    JSON.stringify([
      plan.planId,
      plan.scopeDigest,
      plan.expectedParent,
      plan.rollback,
      plan.tasks.map((t) => [
        t.id,
        t.dependsOn,
        t.criterionIds,
        t.issueIds,
        t.paths,
        t.outcome,
        t.verification,
      ]),
    ]);
  return view(a) === view(b);
}

export type RecordedPlan = Readonly<{ plan: Plan; checked: CheckedPlan }>;

// Serialize reads and writes together. An exception must roll back every change.
export type PlanTransaction = {
  approved(projectId: string, runId: string): PlanScope | undefined;
  plan(projectId: string, runId: string): RecordedPlan | undefined;
  // Replace the current plan and reserve implementation together.
  record(projectId: string, runId: string, recorded: RecordedPlan): void;
};
export type PlanStore = { transact<T>(work: (tx: PlanTransaction) => T): T };
export type PlanReply =
  | Readonly<{ ok: true; checked: CheckedPlan; replayed: boolean }>
  | PlanProblem
  | Readonly<{ ok: false; reason: "not-approved" | "key-conflict" }>;

export function recordPlan(
  store: PlanStore,
  projectId: string,
  runId: string,
  plan: Plan,
): PlanReply {
  return store.transact<PlanReply>((tx) => {
    const scope = tx.approved(projectId, runId);
    if (!scope) return { ok: false, reason: "not-approved" };
    const prior = tx.plan(projectId, runId);
    if (prior?.plan.planId === plan.planId && prior.plan.scopeDigest === scope.scopeDigest) {
      if (!samePlan(prior.plan, plan)) return { ok: false, reason: "key-conflict" };
      return { ok: true, checked: prior.checked, replayed: true };
    }
    const checked = checkPlan(plan, scope);
    if (!checked.ok) return checked;
    tx.record(projectId, runId, { plan, checked });
    return { ok: true, checked, replayed: false };
  });
}
