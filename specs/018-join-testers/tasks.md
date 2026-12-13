# Tasks · Join independent tester reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 015-accept-results, 017-score-reviews. Record available evidence and baseline behavior in `specs/018-join-testers/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/018-join-testers/contracts/behavior.md` in `tests/join-testers.test.ts` and exercise the existing public boundary first.

## US1 · Join independent tester reports

- [ ] T003 [US1] Add a failing example in `tests/join-testers.test.ts` for FR-001 and FR-002. Assert that three unique reports produce one validation request after UI finishes.
- [ ] T004 [US1] In `src/domain/test-group.ts` implement FR-001 against `data-model.md` → `TestGroup.requiredAssignments`. Snapshot required slots and read-only inputs at one head. Derive status from set equality and verified coverage. A completed test finding a bug is distinct from a blocked test.
- [ ] T005 [US1] In `src/application/join-tests.ts` implement FR-002 and enforce `data-model.md` → `TestGroup.requiredAssignments`. Accept only the active attempt per slot. Save one report and conditionally reserve a single join key when the remaining set becomes empty in the transaction.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/join-testers.test.ts` reproduce FR-003. Given UI replies for H1 or its assignment is cancelled, exercise the case where the other two finish on H2. Assert that the join names UI as outstanding and neither existing success is discarded.
- [ ] T007 [US2] In `tests/support/test-group.ts` complete FR-003 and FR-004. Drive one tester, three testers in every completion order and two last reports racing. Retry only a missing slot with a fresh attempt. Restart between acceptance and notification.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/join-testers.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Selective retry

- [ ] T009 [US3] In `tests/join-testers.test.ts` add the SC-004 regression. Finish two slots, replace the third attempt and deliver old then new completions. Compare preserved sibling hashes and exactly one validation intent.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `tests/support/test-group.ts` and its owning operation in `src/application/join-tests.ts`. A failed member may be retried independently without replacing completed siblings or treating a late old reply as success.

## Verification and handoff

- [ ] T011 Run `specs/018-join-testers/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A10, A14 in `specs/018-join-testers/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
