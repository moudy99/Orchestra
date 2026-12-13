# Attempt contract · 014-claim-assignments

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The authoritative rule for `Attempt.status` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two workers see pending operation O1 | both try to claim and send it | one attempt obtains the claim and one provider request is observed |
| US2 | the transport disconnects after submission but before acknowledgement | another worker takes over | the operation is marked uncertain and zero blind resends occur |

**US3 · Expired ownership** — A worker whose claim was replaced cannot send or finalize the replacement worker’s operation. Expire a proven unsent claim and grant a replacement. Resume the first worker. Count zero requests from the superseded token and exactly one from its replacement.

**Inputs** — operationKey, attemptId, claimToken, visitId, assignmentId, externalId, status. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/dispatch.ts` owns the central operation. `src/application/recover.ts` completes the boundary. Release only a proven unsent claim. Look up sent work by its original key. Adopt known results, pause an unknown writer and reject a superseded claim token.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
