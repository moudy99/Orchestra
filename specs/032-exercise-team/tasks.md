# Tasks · Run the Full Team correction journey

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 018-join-testers, 019-validate-defects, 026-connect-t3-agents, 031-review-revisions. Record available evidence and baseline behavior in `specs/032-exercise-team/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/032-exercise-team/contracts/behavior.md` in `tests/exercise-team.test.ts` and exercise the existing public boundary first.

## US1 · Run the Full Team correction journey

- [ ] T003 [US1] Add a failing example in `tests/exercise-team.test.ts` for FR-001 and FR-002. Assert that one correction produces H3, fresh review and three new reports at H3 before finalization.
- [ ] T004 [US1] In `src/application/test-revision.ts` implement FR-001 against `data-model.md` → `Journey.groupIds`. Reserve distinct isolated test assignments. Share only immutable reviewed inputs. Fan out within capacity, join all required reports, then request one independent Staff adjudication.
- [ ] T005 [US1] In `src/application/full-team.ts` implement FR-002 and enforce `data-model.md` → `Journey.groupIds`. Compose existing use cases through one journal. Route valid defects back through the same Planner, Implementer and Reviewer path. Reopen coverage on each new head and preserve advisory decisions.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/exercise-team.test.ts` reproduce FR-003. Given one tester is missing, an old H2 result arrives or Staff remains uncertain, exercise the case where the other roles claim success. Assert that no terminal success appears and the unresolved evidence is named.
- [ ] T007 [US2] In `tests/support/rename-journey.ts` complete FR-003 and FR-004. Drive H0 to H3 with one review fix and one QA fix. Repeat with one tester, lost acknowledgement, out-of-order results and restart. Assert three commits, two charged rounds and one finalization request.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/exercise-team.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · One tester is sufficient when selected

- [ ] T009 [US3] In `tests/exercise-team.test.ts` add the SC-004 regression. Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `tests/support/rename-journey.ts` and its owning operation in `src/application/full-team.ts`. A saved team requiring one tester must complete its join with that tester. A three-tester run must still require its original three members.

## Verification and handoff

- [ ] T011 Run `specs/032-exercise-team/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A10, A11, A12, A14, A15 in `specs/032-exercise-team/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
