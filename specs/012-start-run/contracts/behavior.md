# Start contract · 012-start-run

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04a. It does not assert a public T3 API. The authoritative rule for `Start.requestId` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | workflow F has published revision 3 and project P is at H0 | two submissions share one request key and the first reply is lost | one run pins revision 3 and H0 with one pending interview |
| US2 | the request is retried after F changes | the original key is reused with different inputs | the original run stays unchanged and a conflict explains why a new key is needed |

**US3 · A deliberate second run** — A new request key must allow a new run after the original operation settles. The original retry must still return its first revision. Publish revision 4 after revision 3 was accepted. Retry the original and separately submit a new request. Assert two distinct run IDs and no third interview.

**Inputs** — the command fields requestId, threadId, workflowId, revision, expectedHead and inputRefs. projectId and the actor come from the trusted context, and snapshotDigest from the published revision. Grants are not part of the start command. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/start.ts` owns the central operation. `tests/support/run-store.ts` completes the boundary. Implement an isolated transactional fake with compare-and-set and rollback. Race two starts and mutate the latest template after commit. Compare original receipt before recalculating preflight.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
