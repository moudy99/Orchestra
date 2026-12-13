# Artifact contract · 010-store-artifacts

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W03a. It does not assert a public T3 API. The authoritative rule for `Artifact.digest` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two planning visits both produce plan.md | both finish successfully | each visit opens its own verified bytes and prior links still work |
| US2 | the store stops after publishing bytes but before linking them | the run recovers | unlinked bytes cannot count as complete and matching evidence can be linked once |

**US3 · Orphan recovery** — A matching orphan can be recovered only for the same reserved artifact. Different bytes at that location must be preserved for inspection. Inject interruption after staging, after finalization and after linking. Compare structured and Markdown digests. Hold a conflicting prior file byte-for-byte.

**Inputs** — projectId, runId, visitId, assignmentId, artifactId, kind, parentIds, digest, byteLength. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/adapters/artifacts/store.ts` owns the central operation. `src/application/save-artifact.ts` completes the boundary. Persist an intent before staging. Link both digests only after verification and reconcile interrupted stages by intent identity. Reject an existing mismatched destination. Inject disk failure at each step.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
