# Plan contract · 028-write-plans

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W07b. It does not assert a public T3 API. The authoritative rule for `Plan.tasks` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | C1 through C3 are approved on H0 and only R1 requires a fix | Planner submits ordered work with checks and undo steps | each criterion is mapped, R1 is required once and advisory R2 is visible outside required work |
| US2 | a task depends on itself, omits R1 or expands scope | Planner attempts to finalize the plan | the prior plan and approved draft survive and implementation remains blocked |

**US3 · Exact correction coverage** — An advisory finding may be visible for context but must not become mandatory implementation work. Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.

**Inputs** — planId, scopeDigest, expectedParent, criterionIds, requiredIssueIds, tasks, verification, rollback. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/plan.ts` owns the central operation. `src/application/record-plan.ts` completes the boundary. Build the scoped handoff, render plan.md, verify publication and reserve implementation only on successful commit. Route material scope expansion back to a new user decision.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
