# Tasks · Inspect and rerun run history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check the predecessors listed in `specs/030-inspect-history/plan.md`. Record available evidence and baseline behavior in `specs/030-inspect-history/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/030-inspect-history/contracts/behavior.md` in `tests/inspect-history.test.ts` and exercise the existing public boundary first.

## US1 · Inspect linked evidence safely

- [ ] T003 [US1] Add a failing example in `tests/inspect-history.test.ts` for FR-001 and FR-002. Assert that the correct evaluation shows its role, revision, input links and verified identity.
- [ ] T004 [US1] In `src/application/read-report.ts` implement FR-001 against `data-model.md` → `ReportView.availability`. Follow plan step 1.
- [ ] T005 [US1] In `src/presentation/run/ReportView.tsx` implement FR-002 and enforce `ReportView.availability`. Follow plan step 2.

## US2 · Distinguish unavailable evidence

- [ ] T006 [US2] In `tests/inspect-history.test.ts` reproduce FR-003. With a file replaced, removed or holding an unsafe link, open it after access changed. Assert that no external action runs and missing, changed or denied evidence is clearly distinguished.
- [ ] T007 [US2] In `tests/support/report-fixtures.ts` complete FR-003 and FR-013. Follow plan step 3.

## US3 · Loss of access

- [ ] T008 [US3] In `tests/inspect-history.test.ts` add the SC-003 regression. Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.
- [ ] T009 [US3] Enforce FR-004 at the boundary of `tests/support/report-fixtures.ts` and its owning operation in `src/presentation/run/ReportView.tsx`.

## US4 · Search and reopen run history

- [ ] T010 [US4] Add a failing example in `tests/inspect-history.test.ts` for FR-005 and FR-006. Assert that both runs remain reachable once with pinned names and the prior filters restored.
- [ ] T011 [US4] In `src/application/history.ts` implement FR-005 against `data-model.md` → `HistoryPage.nextCursor`. Follow plan step 4.
- [ ] T012 [US4] In `src/presentation/run/HistoryView.tsx` implement FR-006 and enforce `HistoryPage.nextCursor`. Follow plan step 5.

## US5 · Hide history after access changes

- [ ] T013 [US5] In `tests/inspect-history.test.ts` reproduce FR-007. With the project detached or access revoked during pagination, open an old bookmark. Assert that the unavailable state is visible and no other project’s results are shown.
- [ ] T014 [US5] In `tests/support/history-fixtures.ts` complete FR-007 and FR-013. Follow plan step 6.

## US6 · Pagination consistency

- [ ] T015 [US6] In `tests/inspect-history.test.ts` add the SC-006 regression. Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.
- [ ] T016 [US6] Enforce FR-008 at the boundary of `tests/support/history-fixtures.ts` and its owning operation in `src/presentation/run/HistoryView.tsx`.

## US7 · Rerun a historical workflow

- [ ] T017 [US7] Add a failing example in `tests/inspect-history.test.ts` for FR-009 and FR-010. Assert that one linked run uses revision 2 with fresh consent and the original remains immutable.
- [ ] T018 [US7] In `src/domain/restart.ts` implement FR-009 against `data-model.md` → `RestartChoice.mode`. Follow plan step 7.
- [ ] T019 [US7] In `src/application/restart.ts` implement FR-010 and enforce `RestartChoice.mode`. Follow plan step 8.

## US8 · Block an unsafe restart

- [ ] T020 [US8] In `tests/inspect-history.test.ts` reproduce FR-011. With a historical permission revoked or a write uncertain, choose retry or rerun. Assert that the affected option is blocked with a reason and no grant is reused.
- [ ] T021 [US8] In `src/presentation/run/RestartDialog.tsx` complete FR-011 and FR-013. Follow plan step 9.

## US9 · A deliberate new start

- [ ] T022 [US9] In `tests/inspect-history.test.ts` add the SC-009 regression. Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.
- [ ] T023 [US9] Enforce FR-012 at the boundary of `src/presentation/run/RestartDialog.tsx` and its owning operation in `src/application/restart.ts`.

## Verification and handoff

- [ ] T024 Exercise repeated and reopened observations for US1, US2, US4, US5, US7 and US8 in `tests/inspect-history.test.ts`. Compare subject, disposition and effects against SC-001, SC-002, SC-004, SC-005, SC-007, SC-008 and SC-010. Check redaction and isolation.
- [ ] T025 Run `specs/030-inspect-history/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A07, A14, A16, A17, A21, A22 in `specs/030-inspect-history/progress.md`.
- [ ] T026 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 set up shared fixtures. Each story group establishes its primary behavior, then protection, then its additional boundary: T003–T009, T010–T016 and T017–T023. T024–T026 require all nine stories. Keep tasks sequential because they share fixtures and a single acceptance boundary.
