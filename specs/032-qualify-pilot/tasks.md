# Tasks · Upgrade, uninstall and qualify the Windows pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check the predecessors listed in `specs/032-qualify-pilot/plan.md`. Record available evidence and baseline behavior in `specs/032-qualify-pilot/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/032-qualify-pilot/contracts/behavior.md` in `tests/qualify-pilot.test.ts` and exercise the existing public boundary first.

## US1 · Recover installation and upgrades

- [x] T003 [US1] Add a failing example in the acceptance test for FR-001 and FR-002. Assert the FR-002 outcome.
- [x] T004 [US1] In `installer/windows/preflight.ts` implement FR-001 against `data-model.md` → `Upgrade.stage`, following plan step 1.
- [x] T005 [US1] In `installer/windows/upgrade.ts` implement FR-002 and enforce `Upgrade.stage`, following plan step 2.

## US2 · Protect an upgrade

- [x] T006 [US2] In the acceptance test reproduce FR-003 from its story precondition. Assert the protected outcome.
- [x] T007 [US2] In `installer/windows/repair.ts` complete FR-003 and FR-013, following plan step 3.

## US3 · Forward repair

- [x] T008 [US3] In the acceptance test add the SC-003 regression described in US3.
- [x] T009 [US3] Enforce FR-004 at the boundary of `repair.ts` and its owning operation in `installer/windows/upgrade.ts`.

## US4 · Remove Orchestra without disturbing T3

- [x] T010 [US4] Add a failing example in the acceptance test for FR-005 and FR-006. Assert the FR-006 outcome.
- [x] T011 [US4] In `installer/windows/inventory.ts` implement FR-005 against `data-model.md` → `Uninstall.dataChoice`, following plan step 4.
- [x] T012 [US4] In `installer/windows/uninstall.ts` implement FR-006 and enforce `Uninstall.dataChoice`, following plan step 5.

## US5 · Protect an uninstall

- [x] T013 [US5] In the acceptance test reproduce FR-007 from its story precondition. Assert the protected outcome.
- [x] T014 [US5] In `installer/windows/verify-removal.ts` complete FR-007 and FR-013, following plan step 6.

## US6 · Keep data by default

- [x] T015 [US6] In the acceptance test add the SC-006 regression described in US6.
- [x] T016 [US6] Enforce FR-008 at the boundary of `verify-removal.ts` and its owning operation in `installer/windows/uninstall.ts`.

## US7 · Qualify the first Windows pilot

- [x] T017 [US7] Add a failing example in the acceptance test for FR-009 and FR-010. Assert the FR-010 outcome.
- [x] T018 [US7] In `tests/support/pilot-matrix.ts` implement FR-009 against `data-model.md` → `Qualification.caseResults`, following plan step 7.
- [x] T019 [US7] In `scripts/qualify-release.ts` implement FR-010 and enforce `Qualification.caseResults`, following plan step 8.

## US8 · Protect the release decision

- [x] T020 [US8] In the acceptance test reproduce FR-011 from its story precondition. Assert the protected outcome.
- [x] T021 [US8] In `docs/RELEASE_QUALIFICATION.md` complete FR-011 and FR-013, following plan step 9.

## US9 · Version-specific verdicts

- [x] T022 [US9] In the acceptance test add the SC-009 regression described in US9.
- [x] T023 [US9] Enforce FR-012 at the boundary of `docs/RELEASE_QUALIFICATION.md` and its owning operation in `scripts/qualify-release.ts`.

## Verification and handoff

- [x] T024 Exercise repeated and reopened observations for US1, US2, US4, US5, US7 and US8 in `tests/qualify-pilot.test.ts`. Compare subject, disposition and effects against SC-001, SC-002, SC-004, SC-005, SC-007, SC-008 and SC-010. Check redaction and isolation.
- [x] T025 Run `specs/032-qualify-pilot/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01–A25 in `specs/032-qualify-pilot/progress.md`.
- [x] T026 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 first. Each group runs primary story, protection, then boundary: T003–T009 upgrade, T010–T016 uninstall, T017–T023 qualification. Uninstall follows upgrade, and qualification needs the install through uninstall trace. T024–T026 require all nine stories. Keep tasks sequential because they share fixtures and one acceptance boundary.
