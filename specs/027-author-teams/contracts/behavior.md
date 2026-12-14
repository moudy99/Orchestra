# PortableTeam, AssignmentDraft and GraphEdit contract · 027-author-teams

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11a–W11b. It does not assert a public T3 API. The authoritative rules for `PortableTeam.assets`, `AssignmentDraft.alternates` and `GraphEdit.edgeIds` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a published team includes custom roles, ordered skills and two fallback models | I export and import it into a different project | the draft retains the graph and asset digests while local provider access needs rebinding |
| US2 | a package has an unknown version, redirected asset or hidden grant | I open the import preview | the invalid field is identified and no existing workflow changes |
| US4 | Staff is assigned to scoring and validation | I change only the validation model and reorder its alternatives | the scoring binding stays inherited and preview shows the effective instructions for each step |
| US5 | a skill exceeds the role ceiling or an alternate repeats the primary | I try to publish | an accessible error points to the affected control and the draft remains editable |
| US7 | a team has a review step and two testers | I add a score branch, bounded return and joined tests in list and graph views | both documents compile to the same route and keyboard focus stays on the edited step |
| US8 | I remove a required edge or connect an unbounded cycle | I preview and then undo | the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs |

**US3 · Portability without authority** — FR-004. Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

**US6 · Reset inheritance** — FR-008. Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.

**US9 · Reversible removal** — FR-012. Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/exchange-workflow.ts` owns exchange and `src/presentation/designer/ImportPreview.tsx` completes it. `src/presentation/designer/Inspector.tsx` owns assignment edits and `src/application/preview-assignment.ts` completes them. `src/presentation/designer/StepList.tsx` owns route edits and `src/presentation/designer/GraphCanvas.tsx` completes them. Each step is in the [plan](../plan.md).

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
