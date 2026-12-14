# WorkflowRevision, CompiledGraph and LibraryEntry contract · 026-define-teams

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W10a–W11a. It does not assert a public T3 API. The authoritative rules for `WorkflowRevision.executionDigest`, `CompiledGraph.repeats` and `LibraryEntry.normalizedName` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the starter contains a Staff role used twice | I change only its validation assignment and move two nodes | the new revision reflects one model override and layout alone preserves execution identity |
| US2 | an imported revision has duplicate IDs, an unknown schema or a missing skill | I try to publish | the prior version remains runnable and the invalid element is identified |
| US4 | a graph has approval, a review return with a finite budget and an exact tester join | I validate it | one deterministic route exists for every declared outcome and all successful paths include the required gates |
| US5 | a return bypasses its counter, an input exists on only one branch or two writers overlap | I validate the graph | publication fails and identifies each affected node, port or edge |
| US7 | the built-in Full Team and a private copy exist | I rename the copy, archive it and restore it | the picker lists one restored copy with the same identity and old runs show their original names |
| US8 | another editor publishes first or a trimmed name collides | I save the stale draft | the current revision survives and I can compare changes or save a separate copy |

**US3 · Meaningful revision identity** — FR-004. Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

**US6 · Counter bypass** — FR-008. Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.

**US9 · Restore conflicts** — FR-012. Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/domain/revision.ts` owns revisions and `src/adapters/migrate-team.ts` completes them. `src/domain/graph-safety.ts` owns graph safety and `src/application/compile-workflow.ts` completes compilation. `src/application/library.ts` owns the library and `src/presentation/designer/Library.tsx` completes it. Each step is in the [plan](../plan.md).

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
