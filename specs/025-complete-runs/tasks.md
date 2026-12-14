# Tasks · Complete a Full Team run and rebuild its view

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

Test tasks for US1–US3 work in `tests/exercise-team.test.ts`, for US4–US6 in `tests/finalize-run.test.ts` and for US7–US9 in `tests/project-run-events.test.ts`. Each asserts the story's expected observation from the [contract](contracts/behavior.md). Every implementation task follows the named plan step.

## Setup and prerequisites

- [x] T001 Check the predecessors listed in `plan.md`. Record available evidence and baseline behavior in `specs/025-complete-runs/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/025-complete-runs/contracts/behavior.md` and exercise the existing public boundary first.

## US1 · Run the Full Team correction journey

- [x] T003 [US1] Add a failing example for FR-001 and FR-002.
- [x] T004 [US1] In `src/application/test-revision.ts` implement FR-001 against `data-model.md` → `Journey.groupIds` (plan step 1).
- [x] T005 [US1] In `src/application/full-team.ts` implement FR-002 and enforce `Journey.groupIds` (step 2).

## US2 · Protect the correction journey

- [x] T006 [US2] Reproduce FR-003 from the US2 precondition.
- [x] T007 [US2] In `tests/support/rename-journey.ts` complete FR-003 and FR-013 for the journey (step 3).

## US3 · One tester is sufficient when selected

- [x] T008 [US3] Add the SC-003 regression from the US3 check.
- [x] T009 [US3] Enforce FR-004 at the boundary of `rename-journey.ts` and its owning operation in `src/application/full-team.ts`.

## US4 · Produce a verified final report

- [x] T010 [US4] Add a failing example for FR-005 and FR-006.
- [x] T011 [US4] In `src/domain/completion.ts` implement FR-005 against `data-model.md` → `FinalIndex.artifacts` (step 4).
- [x] T012 [US4] In `src/application/finalize.ts` implement FR-006 and enforce `FinalIndex.artifacts` (step 5).

## US5 · Protect completion

- [x] T013 [US5] Reproduce FR-007 from the US5 precondition.
- [x] T014 [US5] In `src/adapters/artifacts/final-report.ts` complete FR-007 and FR-013 for the final report (step 6).

## US6 · Historical integrity

- [x] T015 [US6] Add the SC-006 regression from the US6 check.
- [x] T016 [US6] Enforce FR-008 at the boundary of `final-report.ts` and its owning operation in `src/application/finalize.ts`.

## US7 · Rebuild one consistent run view

- [ ] T017 [US7] Add a failing example for FR-009 and FR-010.
- [ ] T018 [US7] In `src/application/views.ts` implement FR-009 against `data-model.md` → `ViewCursor.sequence` (step 7).
- [ ] T019 [US7] In `src/application/subscribe.ts` implement FR-010 and enforce `ViewCursor.sequence` (step 8).

## US8 · Hold an inconsistent view

- [ ] T020 [US8] Reproduce FR-011 from the US8 precondition.
- [ ] T021 [US8] In `src/adapters/t3/subscriptions.ts` complete FR-011 and FR-013 for the run view (step 9).

## US9 · Cursor expiration

- [ ] T022 [US9] Add the SC-009 regression from the US9 check.
- [ ] T023 [US9] Enforce FR-012 at the boundary of `subscriptions.ts` and its owning operation in `src/application/subscribe.ts`.

## Verification and handoff

- [ ] T024 Exercise repeated and reopened observations for US1, US2, US4, US5, US7 and US8. Compare subject, disposition and effects against SC-001, SC-002, SC-004, SC-005, SC-007, SC-008 and SC-010. Check redaction and isolation.
- [ ] T025 Run `specs/025-complete-runs/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A10–A12, A14–A17, A21 in `specs/025-complete-runs/progress.md`.
- [ ] T026 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — Sequential, sharing one fixture set: T001–T002, the journey (T003–T009), the final report (T010–T016), the run view (T017–T023), then T024–T026 after all nine stories.
