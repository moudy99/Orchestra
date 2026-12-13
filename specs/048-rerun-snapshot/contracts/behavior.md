# RestartChoice contract · 048-rerun-snapshot

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W13b. It does not assert a public T3 API. The authoritative rule for `RestartChoice.mode` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a completed run references revision 2 and the library now holds revision 4 | I choose rerun from snapshot and confirm a new baseline | one linked run uses revision 2 with fresh consent and the original remains immutable |
| US2 | a historical permission was revoked or a write remains uncertain | I choose retry or rerun | the affected option is blocked with a reason and no grant is reused |

**US3 · A deliberate new start** — Starting the latest team must show the differences from the selected snapshot before requiring fresh authorization. Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.

**Inputs** — sourceRunId, mode, sourceRevision, selectedRevision, newBase, requestId, consentRef. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/restart.ts` owns the central operation. `src/presentation/run/RestartDialog.tsx` completes the boundary. Show a revision and grant comparison before confirming. Test archived templates, repeated clicks, lost responses and a superseded latest version.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
