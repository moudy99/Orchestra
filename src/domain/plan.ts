import { firstDuplicate } from "./evidence.ts";

export type PlanTask = Readonly<{
  id: string;
  dependsOn: readonly string[];
  criterionIds: readonly string[];
  issueIds: readonly string[];
  paths: readonly string[];
  outcome: string;
  verification: string;
}>;
export type Plan = Readonly<{
  planId: string;
  scopeDigest: string;
  expectedParent: string;
  tasks: readonly PlanTask[];
  rollback: string;
}>;
export type PlanScope = Readonly<{
  scopeDigest: string;
  parent: string;
  criterionIds: readonly string[];
  requiredIssueIds: readonly string[];
  advisoryIssueIds: readonly string[];
}>;
export type PlanProblem = Readonly<{
  ok: false;
  reason:
    | "scope-changed"
    | "duplicate-task"
    | "missing-dependency"
    | "cycle"
    | "expands-scope"
    | "advisory-required"
    | "missing-criterion"
    | "missing-correction"
    | "repeated-correction";
  id?: string;
}>;
export type CheckedPlan = Readonly<{
  ok: true;
  order: readonly string[];
  advisory: readonly string[];
}>;

const problem = (reason: PlanProblem["reason"], id?: string): PlanProblem => ({
  ok: false,
  reason,
  id,
});

function checkTask(task: PlanTask, scope: PlanScope): PlanProblem | undefined {
  if (!task.criterionIds.length && !task.issueIds.length) return problem("expands-scope", task.id);
  const outside = task.criterionIds.find((id) => !scope.criterionIds.includes(id));
  if (outside) return problem("expands-scope", outside);
  const advisory = task.issueIds.find((id) => scope.advisoryIssueIds.includes(id));
  if (advisory) return problem("advisory-required", advisory);
  const unknown = task.issueIds.find((id) => !scope.requiredIssueIds.includes(id));
  return unknown ? problem("expands-scope", unknown) : undefined;
}

function checkCoverage(tasks: readonly PlanTask[], scope: PlanScope): PlanProblem | undefined {
  for (const task of tasks) {
    const found = checkTask(task, scope);
    if (found) return found;
  }
  const uncovered = scope.criterionIds.find(
    (id) => !tasks.some((t) => t.criterionIds.includes(id)),
  );
  if (uncovered) return problem("missing-criterion", uncovered);
  for (const id of scope.requiredIssueIds) {
    const count = tasks.filter((t) => t.issueIds.includes(id)).length;
    if (count !== 1) return problem(count ? "repeated-correction" : "missing-correction", id);
  }
  return undefined;
}

function order(tasks: readonly PlanTask[]): readonly string[] | PlanProblem {
  const ids = new Set(tasks.map((t) => t.id));
  const missing = tasks.flatMap((t) => t.dependsOn).find((id) => !ids.has(id));
  if (missing) return problem("missing-dependency", missing);
  const placed: string[] = [];
  while (placed.length < tasks.length) {
    const open = tasks.filter((t) => !placed.includes(t.id));
    const next = open.find((t) => t.dependsOn.every((id) => placed.includes(id)));
    if (!next) return problem("cycle", open[0].id);
    placed.push(next.id);
  }
  return placed;
}

export function checkPlan(plan: Plan, scope: PlanScope): CheckedPlan | PlanProblem {
  if (plan.scopeDigest !== scope.scopeDigest || plan.expectedParent !== scope.parent)
    return problem("scope-changed");
  const duplicate = firstDuplicate(plan.tasks.map((t) => t.id));
  if (duplicate >= 0) return problem("duplicate-task", plan.tasks[duplicate].id);
  const uncovered = checkCoverage(plan.tasks, scope);
  if (uncovered) return uncovered;
  const sorted = order(plan.tasks);
  if ("ok" in sorted) return sorted;
  return { ok: true, order: sorted, advisory: scope.advisoryIssueIds };
}
