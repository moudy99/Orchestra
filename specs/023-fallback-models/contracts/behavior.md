# Fallback contract · 023-fallback-models

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W06b. It does not assert a public T3 API. The authoritative rule for `Fallback.reason` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the primary is out of quota and the first alternate resolves to the same binding | a second distinct authorized model is available | one new attempt receives the same approved input digests and the change is attributed |
| US2 | the primary was denied a tool or its write is uncertain | a fallback is considered | no alternate receives data and the run shows the precise recovery action |

**US3 · Exhausted alternatives** — Stop with a visible capacity reason when all permitted alternatives are used. A change of provider must never erase attempt history. Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.

**Inputs** — assignmentId, attemptId, reason, usedPairs, remainingPairs, inputDigests, effectKey. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/binding.ts` owns the central operation. `src/application/dispatch.ts` completes the boundary. Open a distinct thread and attempt on change. Link prior reason and actual identity. Retain earlier completed siblings and reject late results from the old attempt. Stop on exhaustion.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
