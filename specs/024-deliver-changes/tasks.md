# Tasks · Isolate, verify and review a change

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check the predecessors listed in `specs/024-deliver-changes/plan.md`. Record available evidence and baseline behavior in `specs/024-deliver-changes/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/024-deliver-changes/contracts/behavior.md` in `tests/isolate-workspace.test.ts`, `tests/verify-commit.test.ts` and `tests/review-revisions.test.ts` and exercise the existing public boundary first.

## US1 · Prepare an isolated writable workspace

- [x] T003 [US1] Add a failing example in `tests/isolate-workspace.test.ts` for FR-001 and FR-002. Assert that one owned workspace opens at H0 and the original file remains byte-identical.
- [x] T004 [US1] In `src/adapters/git/inspect.ts` implement FR-001 against `data-model.md` → `Workspace.leaseToken` as in plan step 1. Reject redirected or ambiguous roots.
- [x] T005 [US1] In `src/application/prepare-workspace.ts` implement FR-002 and enforce `Workspace.leaseToken` as in plan step 2. Acquire the scoped lease before creation.

## US2 · Refuse a competing workspace claim

- [x] T006 [US2] In `tests/isolate-workspace.test.ts` reproduce FR-003: a second run requests the same writable location or the parent moves, and the writer attempts to claim access. Assert that the competing write is refused and existing work is preserved.
- [x] T007 [US2] In `src/adapters/git/workspace.ts` complete FR-003 and FR-013 as in plan step 3. Never delete a dirty or unowned directory.
- [x] T008 [US2] Exercise repeated and reopened observations for US1 and US2 in `tests/isolate-workspace.test.ts`. Compare subject, disposition and effects against SC-001, SC-002 and SC-010. Check redaction and isolation.

## US3 · Workspace identity

- [x] T009 [US3] In `tests/isolate-workspace.test.ts` add the SC-003 regression. Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.
- [x] T010 [US3] Enforce FR-004 at the boundary of `src/adapters/git/workspace.ts` and its owning operation in `src/application/prepare-workspace.ts`.

## US4 · Verify one local implementation commit

- [x] T011 [US4] Add a failing example in `tests/verify-commit.test.ts` for FR-005 and FR-006. Assert that recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree.
- [x] T012 [US4] In `src/domain/change.ts` implement FR-005 against `data-model.md` → `WriteIntent.parentSha` as in plan step 4. Require a changed tree. Reject secret-bearing files and unapproved tools.
- [x] T013 [US4] In `src/adapters/git/commit.ts` implement FR-006 and enforce `WriteIntent.parentSha` as in plan step 5. Record the operation key and expected tree before the single authorized local commit.

## US5 · Refuse an unverified commit

- [x] T014 [US5] In `tests/verify-commit.test.ts` reproduce FR-007: a hook fails, an extra path is staged or another writer changes HEAD, and the operation reaches its final check. Assert that no unverified revision is accepted and all pending user changes remain available.
- [ ] T015 [US5] In `src/application/reconcile-write.ts` complete FR-007 and FR-013 as in plan step 6. Pause ambiguous writes and invalidate every old clearance.
- [x] T016 [US5] Exercise repeated and reopened observations for US4 and US5 in `tests/verify-commit.test.ts`. Compare subject, disposition and effects against SC-004, SC-005 and SC-010. Check redaction and isolation.

## US6 · Changed tree proof

- [x] T017 [US6] In `tests/verify-commit.test.ts` add the SC-006 regression. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.
- [x] T018 [US6] Enforce FR-008 at the boundary of `src/application/reconcile-write.ts` and its owning operation in `src/adapters/git/commit.ts`.

## US7 · Review and repair a changed revision

- [ ] T019 [US7] Add a failing example in `tests/review-revisions.test.ts` for FR-009 and FR-010. Assert that one correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing.
- [ ] T020 [US7] In `src/domain/review-round.ts` implement FR-009 against `data-model.md` → `ReviewRound.rechecks` as in plan step 7. Reject a silent disappearance or foreign-head recheck.
- [ ] T021 [US7] In `src/application/review-revision.ts` implement FR-010 and enforce `ReviewRound.rechecks` as in plan step 8. Allow only verified clear heads into testing.

## US8 · Hold testing without a recheck

- [ ] T022 [US8] In `tests/review-revisions.test.ts` reproduce FR-011: the H2 reviewer omits the R1 recheck or replays H1 clearance, and the team requests testing. Assert that no test group starts and the missing recheck is named.
- [ ] T023 [US8] In `tests/support/review-route.ts` complete FR-011 and FR-013 as in plan step 9. Compare correction count, required IDs, model attribution and next cursor before and after replay.
- [ ] T024 [US8] Exercise repeated and reopened observations for US7 and US8 in `tests/review-revisions.test.ts`. Compare subject, disposition and effects against SC-007, SC-008 and SC-010. Check redaction and isolation.

## US9 · Earlier fix regression

- [ ] T025 [US9] In `tests/review-revisions.test.ts` add the SC-009 regression. Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.
- [ ] T026 [US9] Enforce FR-012 at the boundary of `tests/support/review-route.ts` and its owning operation in `src/application/review-revision.ts`.

## Verification and handoff

- [ ] T027 Run `specs/024-deliver-changes/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A08, A09, A12, A13, A14, A15 in `specs/024-deliver-changes/progress.md`.
- [ ] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 prepare all fixtures. Each group runs primary behavior, protection and integration, then its additional boundary: T003–T010 workspace, T011–T018 commit, T019–T026 review. The commit group needs the workspace and review needs the verified commit. T027–T028 require all nine stories. Keep tasks sequential within a group because they share fixtures and one acceptance boundary.
