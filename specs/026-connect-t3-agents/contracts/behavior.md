# HostTurn contract · 026-connect-t3-agents

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W06a. It does not assert a public T3 API. The authoritative rule for `HostTurn.turnRef` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two read-only roles use different verified bindings | the second receives the first report | both thread identities and actual models are recorded and the report digest matches |
| US2 | T3 retries an interrupted operation or an answer lacks authenticated ownership | the adapter receives an ambiguous completion | the run pauses for reconciliation and neither a repeated effect nor approval is accepted |

**US3 · Disconnect and retry** — A reconnect must correlate each trusted result with its original attempt. Unknown actual model identity cannot be displayed as verified. Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.

**Inputs** — projectId, runId, operationKey, attemptId, threadRef, turnRef, requestedBinding, actualBinding. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/adapters/t3/events.ts` owns the central operation. `src/entrypoints/t3.ts` completes the boundary. Inject one selected journal and dispatcher. Keep host Effect and Schema values at the edge. Dispose listeners on disconnect, reconcile before retry and test two fake roles before authorized read-only trials.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
