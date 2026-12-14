# Workspace, WriteIntent and ReviewRound contract · 024-deliver-changes

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W08a–W09a. It does not assert a public T3 API. The authoritative rules for `Workspace.leaseToken`, `WriteIntent.parentSha` and `ReviewRound.rechecks` are in the data model.

**Scenario matrix** — Each user story in the [spec](../spec.md) states its precondition, action and requirement. US1, US4 and US7 are accepted paths. US2, US5 and US8 are refusals.

**US3 · Workspace identity** — FR-004. Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

**US6 · Changed tree proof** — FR-008. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

**US9 · Earlier fix regression** — FR-012. Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

**Inputs** — The fields of each record in the data model. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/prepare-workspace.ts` owns workspace preparation and `src/adapters/git/workspace.ts` completes it. `src/adapters/git/commit.ts` owns the commit and `src/application/reconcile-write.ts` completes it. `src/application/review-revision.ts` owns review and `tests/support/review-route.ts` completes it. Each step is in the [plan](../plan.md).

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
