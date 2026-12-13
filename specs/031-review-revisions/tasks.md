# Tasks · Review and repair a changed revision

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 017-score-reviews, 020-bound-corrections, 021-budget-work, 023-fallback-models, 030-verify-commit. Record available evidence and baseline behavior in `specs/031-review-revisions/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/031-review-revisions/contracts/behavior.md` in `tests/review-revisions.test.ts` and exercise the existing public boundary first.

## US1 · Review and repair a changed revision

- [ ] T003 [US1] Add a failing example in `tests/review-revisions.test.ts` for FR-001 and FR-002. Assert that one correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing.
- [ ] T004 [US1] In `src/domain/review-round.ts` implement FR-001 against `data-model.md` → `ReviewRound.rechecks`. Check cumulative diff baseline and latest parent. Preserve occurrence IDs, explicit empty review and reproduction outcomes. Reject a silent disappearance or foreign-head recheck.
- [ ] T005 [US1] In `src/application/review-revision.ts` implement FR-002 and enforce `data-model.md` → `ReviewRound.rechecks`. Give Reviewer read-only context. Hand every finding to Staff. Route accepted batches through the correction ledger, new plan, implementation and fresh review. Allow only verified clear heads into testing.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/review-revisions.test.ts` reproduce FR-003. Given the H2 reviewer omits the R1 recheck or replays H1 clearance, exercise the case where the team requests testing. Assert that no test group starts and the missing recheck is named.
- [ ] T007 [US2] In `tests/support/review-route.ts` complete FR-003 and FR-004. Simulate a renamed unresolved finding, an exhausted limit and a quota fallback. Compare correction count, required IDs, model attribution and next cursor before and after replay.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/review-revisions.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Earlier fix regression

- [ ] T009 [US3] In `tests/review-revisions.test.ts` add the SC-004 regression. Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `tests/support/review-route.ts` and its owning operation in `src/application/review-revision.ts`. A new finding that reopens an earlier defect must retain its prior attempts and evidence rather than silently clearing that defect.

## Verification and handoff

- [ ] T011 Run `specs/031-review-revisions/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A09, A12, A13 in `specs/031-review-revisions/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
