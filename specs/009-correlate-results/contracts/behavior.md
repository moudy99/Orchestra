# Delivery contract · 009-correlate-results

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W02b. It does not assert a public T3 API. The authoritative rule for `Delivery.eventId` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | attempt A2 is bound to thread T2 and H2 with input digest D | its result event E7 arrives twice | one result is eligible for acceptance and the second delivery returns the existing disposition |
| US2 | A1 was superseded or a parent digest differs | a valid-looking reply for H1 arrives | it is classified as stale with zero progress on H2 |

**US3 · Conflicting redelivery** — Treat a changed reply under the same source event identity as a conflict. Never replace the original evidence. Replay E7 from a different trusted source, then reuse the original key with changed bytes. Verify source isolation and an immutable original digest.

**Inputs** — the trusted envelope `sourceId`, `eventId` and `externalRef`, and the report claims `runId`, `visitId`, `assignmentId`, `attemptId`, `head`, `parentDigests` and `actualModel`. See the [data model](../data-model.md). Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/correlation.ts` owns the central operation. `src/application/classify-result.ts` completes the boundary. Return a typed receipt proposal for current evidence, expose only safe metadata for rejected events and leave cursor mutation to the transaction owner. Test cross-project collisions.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
