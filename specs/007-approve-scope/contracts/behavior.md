# Answer contract · 007-approve-scope

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W02a. It does not assert a public T3 API. The authoritative rule for `Answer.choice` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | open Q2 for D2 at version 8 with no unresolved questions | the owner approves twice with the same request | one planning action is reserved and both replies identify it |
| US2 | a second tab still shows D1 or a report claims approval | that answer arrives after D2 replaced D1 | Q2 stays open, no action is reserved and the owner can still revise D2 |

**US3 · Revision feedback** — Reject whitespace-only revision requests. A valid revision closes Q2 and opens one Analyst visit without approving D2. Race different request keys at version 8. Commit one answer and reject the stale loser. Inject failure after reserving the action and require a complete rollback.

**Inputs** — requestId, runId, questionId, expectedVersion, draftDigest, choice, feedback. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/domain/approval.ts` owns the central operation. `src/application/answer.ts` completes the boundary. Look up the actor-scoped receipt before checking version. Compare request digest, then atomically close Q2, save the answer and reserve one intent. Inject a rollback in a copy-on-write fake.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
