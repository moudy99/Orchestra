# Tasks · Verify one local implementation commit

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 014-claim-assignments, 029-isolate-workspace. Record available evidence and baseline behavior in `specs/030-verify-commit/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/030-verify-commit/contracts/behavior.md` in `tests/verify-commit.test.ts` and exercise the existing public boundary first.

## US1 · Verify one local implementation commit

- [ ] T003 [US1] Add a failing example in `tests/verify-commit.test.ts` for FR-001 and FR-002. Assert that recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree.
- [ ] T004 [US1] In `src/domain/change.ts` implement FR-001 against `data-model.md` → `WriteIntent.parentSha`. Compare permitted paths, staged modes, unexpected deletions, proposed tree and actual check evidence. Require a changed tree. Reject secret-bearing files and unapproved tools.
- [ ] T005 [US1] In `src/adapters/git/commit.ts` implement FR-002 and enforce `data-model.md` → `WriteIntent.parentSha`. Record the operation key and expected tree before executing the single authorized local commit. Preserve hook policy. Inspect actual parent, tree and diff independently after success.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/verify-commit.test.ts` reproduce FR-003. Given a hook fails, an extra path is staged or another writer changes HEAD, exercise the case where the operation reaches its final check. Assert that no unverified revision is accepted and all pending user changes remain available.
- [ ] T007 [US2] In `src/application/reconcile-write.ts` complete FR-003 and FR-004. Recheck lease and barrier before sending. On reconnect adopt only matching operation, parent and tree evidence. Pause ambiguous writes. Link implementation.md and invalidate every old clearance.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/verify-commit.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Changed tree proof

- [ ] T009 [US3] In `tests/verify-commit.test.ts` add the SC-004 regression. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/reconcile-write.ts` and its owning operation in `src/adapters/git/commit.ts`. A commit with the expected parent but a different tree cannot count as the requested implementation.

## Verification and handoff

- [ ] T011 Run `specs/030-verify-commit/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A08, A14, A15 in `specs/030-verify-commit/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
