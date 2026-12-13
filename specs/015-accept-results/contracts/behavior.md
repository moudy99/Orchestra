# Settlement contract · 015-accept-results

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The authoritative rule for `Settlement.sourceEventId` is in the data model.

| Case | Precondition                                                    | Action                                 | Expected observation                                  |
| ---- | --------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| US1  | an acknowledged attempt returns complete verified evidence      | the result is delivered twice          | one settlement and one legal next intent exist        |
| US2  | a file is missing or cancellation wins while evidence is staged | the result reaches the commit boundary | no next work opens and staged evidence is recoverable |

**US3 · Receipt after interruption** — After acceptance but before notification, a repeated delivery must return its recorded outcome without scheduling more work. Interrupt immediately after the transition commits. Replay with the same evidence and count one receipt, one artifact link and one next intent.

**Inputs** — the delivery's source, event and external reference, and the staged evidence. The settlement records operationKey, attemptId, sourceEventId, artifactIds and outcome, plus expectedVersion read from trusted run state, never from the caller. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/settlement.ts` owns the central operation. `src/application/run.ts` completes the boundary. Settle the attempt, save the delivery receipt, link evidence and append the decision and permitted next intents atomically. Race a cancellation and a duplicate reply against commit.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
