# Correction contract · 020-bound-corrections

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W05c. It does not assert a public T3 API. The authoritative rule for `Correction.canonicalIds` is in the data model.

| Case | Precondition                                                        | Action                                               | Expected observation                                                           |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| US1  | one review batch contains two required IDs with remaining allowance | planning is requested and the same event is replayed | one round is charged once and both issues receive one attempt                  |
| US2  | a previously charged defect returns under an alias after restart    | a third attempt is requested for it                  | the run pauses with its history and no new round or planning action is written |

**US3 · Shared exhaustion** — Alternating review and tester fixes must not reset the shared limit. Refusing a round must consume none of the remaining allowances. Use three prior review rounds and two QA rounds. Reject another QA round even when its category has room. Compare every counter before and after.

**Inputs** — roundId, sourceGate, head, canonicalIds, reviewRounds, qaRounds, totalRounds, attempts. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/request-correction.ts` owns the central operation. `tests/support/correction-history.ts` completes the boundary. Replay review 3/4, QA 3/4, total 5/6 and per-issue 2/3. Vary aliases, mixed batches, repeated callbacks and restart. Confirm no partial charges on refusal.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
