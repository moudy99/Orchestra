# GraphEdit contract · 039-edit-routes

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11b. It does not assert a public T3 API. The authoritative rule for `GraphEdit.edgeIds` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a team has a review step and two testers | I add a score branch, bounded return and joined tests in list and graph views | both documents compile to the same route and keyboard focus stays on the edited step |
| US2 | I remove a required edge or connect an unbounded cycle | I preview and then undo | the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs |

**US3 · Reversible removal** — Undoing deletion of a connected node must restore its identity, all incident edges and the selected keyboard control. Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.

**Inputs** — nodeIds, edgeIds, ports, position, condition, joinId, counterId, selectedId. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/designer/StepList.tsx` owns the central operation. `src/presentation/designer/GraphCanvas.tsx` completes the boundary. Bind the same actions to React Flow after UI proof. Convert compiler pointers into focusable diagnostics. Compare list and canvas results on identical input, 200 percent text size and a narrow viewport.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
