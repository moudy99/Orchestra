# RemovalIntent contract · 050-remove-history

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13b. It does not assert a public T3 API. The authoritative rule for `RemovalIntent.exclusiveIds` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | an inactive run shares one artifact with an active run | I confirm removal of the inactive history | only its exclusive owned evidence is removed and the shared artifact still verifies |
| US2 | a selected run becomes active or a directory is redirected after preview | I confirm the old selection | cleanup stops before touching protected files and the changed inventory is shown |

**US3 · Cleanup interruption** — Rerunning a partially completed removal must only finish the previously authorized inventory and preserve newly shared evidence. Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.

**Inputs** — projectId, runIds, expectedVersions, exclusiveIds, retainedIds, confirmationDigest. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/remove-history.ts` owns the central operation. `src/presentation/run/RemovalPreview.tsx` completes the boundary. Display exactly what remains and why. Verify cancellation, a shared artifact, a resumed run, external path replacement and retry after one unlink failure in a temporary root.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
