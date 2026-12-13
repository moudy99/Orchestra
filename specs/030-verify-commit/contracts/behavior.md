# WriteIntent contract · 030-verify-commit

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W08b. It does not assert a public T3 API. The authoritative rule for `WriteIntent.parentSha` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the leased Implementer supplies the authorized patch at H0 | the commit succeeds but its acknowledgement is lost | recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree |
| US2 | a hook fails, an extra path is staged or another writer changes HEAD | the operation reaches its final check | no unverified revision is accepted and all pending user changes remain available |

**US3 · Changed tree proof** — A commit with the expected parent but a different tree cannot count as the requested implementation. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

**Inputs** — operationKey, leaseToken, parentSha, proposedTree, paths, checkEvidence, newHead. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/adapters/git/commit.ts` owns the central operation. `src/application/reconcile-write.ts` completes the boundary. Recheck lease and barrier before sending. On reconnect adopt only matching operation, parent and tree evidence. Pause ambiguous writes. Link implementation.md and invalidate every old clearance.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
