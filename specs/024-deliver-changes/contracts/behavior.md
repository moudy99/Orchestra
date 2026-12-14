# Workspace, WriteIntent and ReviewRound contract · 024-deliver-changes

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W08a–W09a. It does not assert a public T3 API. The authoritative rules for `Workspace.leaseToken`, `WriteIntent.parentSha` and `ReviewRound.rechecks` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | the original project contains an unrelated dirty file | an approved plan requests an isolated workspace at H0 | one owned workspace opens at H0 and the original file remains byte-identical |
| US2 | a second run requests the same writable location or the parent moves | the writer attempts to claim access | the competing write is refused and existing work is preserved |
| US4 | the leased Implementer supplies the authorized patch at H0 | the commit succeeds but its acknowledgement is lost | recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree |
| US5 | a hook fails, an extra path is staged or another writer changes HEAD | the operation reaches its final check | no unverified revision is accepted and all pending user changes remain available |
| US7 | H1 has R1 scored 8 and R2 scored 5 | the team fixes R1 in H2 | one correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing |
| US8 | the H2 reviewer omits the R1 recheck or replays H1 clearance | the team requests testing | no test group starts and the missing recheck is named |

**US3 · Workspace identity** — FR-004. Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

**US6 · Changed tree proof** — FR-008. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

**US9 · Earlier fix regression** — FR-012. Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/prepare-workspace.ts` owns workspace preparation and `src/adapters/git/workspace.ts` completes it. `src/adapters/git/commit.ts` owns the commit and `src/application/reconcile-write.ts` completes it. `src/application/review-revision.ts` owns review and `tests/support/review-route.ts` completes it. Each step is in the [plan](../plan.md).

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
