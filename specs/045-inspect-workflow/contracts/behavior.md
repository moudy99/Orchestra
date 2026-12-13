# VisitView contract · 045-inspect-workflow

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13a. It does not assert a public T3 API. The authoritative rule for `VisitView.visitId` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a team returns to Planner twice and two testers are now active | I select an earlier visit and switch between graph and list | prior evidence stays selected while both views agree on active work, head and remaining limits |
| US2 | a pause is pending or a tester is missing | I open the join and request an unavailable action | the blocker names the outstanding assignment and no new action is sent |

**US3 · Stable historic selection** — Live activity must not move a user away from an earlier visit they deliberately selected. Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

**Inputs** — runId, nodeId, visitId, attemptIds, round, head, elapsedMs, remainingBudget, allowedActions. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/run/WorkflowView.tsx` owns the central operation. `src/presentation/run/VisitDetails.tsx` completes the boundary. Show each attempt, model transfer, remaining members and disposition. Share the question card with Chat. Test selection retention, long text, reduced motion and focus restoration.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
