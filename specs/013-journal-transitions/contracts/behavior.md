# Transition contract · 013-journal-transitions

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04a. It does not assert a public T3 API. The authoritative rule for `Transition.expectedVersion` is in the data model.

| Case | Precondition                                         | Action                                                      | Expected observation                                             |
| ---- | ---------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------- |
| US1  | a run at version 4 ends at event 9                   | one accepted decision emits two events and a pending action | version 5 ends at event 11 with exactly one receipt and action   |
| US2  | two workers act on version 4 or a write fails midway | the losing transaction exits                                | no partial cursor, event, counter or reservation becomes visible |

**US3 · Commit ordering** — Each accepted change must have a contiguous history. Failed writes must leave no gap visible to a reader. Read from version 4 while the transaction is open, then retry after rollback. Observe either sequence 9 or 11, never an intermediate sequence 10.

**Inputs** — runId, expectedVersion, requestKey, events, nextState, intents, receipt. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/run.ts` owns the central operation. `tests/support/run-store.ts` completes the boundary. Extend the shared fake with failure injection before each mutation. Replay committed events from sequence zero and compare cursor, counters, question and pending effects against stored state.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
