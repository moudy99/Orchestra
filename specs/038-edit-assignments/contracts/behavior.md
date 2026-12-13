# AssignmentDraft contract · 038-edit-assignments

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W11b. It does not assert a public T3 API. The authoritative rule for `AssignmentDraft.alternates` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | Staff is assigned to scoring and validation | I change only the validation model and reorder its alternatives | the scoring binding stays inherited and preview shows the effective instructions for each step |
| US2 | a skill exceeds the role ceiling or an alternate repeats the primary | I try to publish | an accessible error points to the affected control and the draft remains editable |

**US3 · Reset inheritance** — Resetting a step override must restore only that step’s inherited settings without changing the role default or sibling assignments. Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.

**Inputs** — roleId, stepId, displayName, systemPrompt, skillIds, permissions, primary, alternates. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/presentation/designer/Inspector.tsx` owns the central operation. `src/application/preview-assignment.ts` completes the boundary. Call the shared binding and compiler policies on synthetic assignments. Return field pointers for blank prompts, duplicate candidates, unknown skills and access conflicts. Make no provider calls.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
