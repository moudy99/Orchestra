# Tasks · Exchange teams and edit agents and routes

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check the predecessors listed in `specs/027-author-teams/plan.md`. Record available evidence and baseline behavior in `specs/027-author-teams/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/027-author-teams/contracts/behavior.md` in `tests/exchange-workflows.test.ts`, `tests/edit-assignments.test.ts` and `tests/edit-routes.test.ts` and exercise the existing public boundary first.

## US1 · Import and export a portable team

- [x] T003 [US1] Add a failing example in `tests/exchange-workflows.test.ts` for FR-001 and FR-002. Assert that the draft retains the graph and asset digests while local provider access needs rebinding.
- [x] T004 [US1] In `src/adapters/contracts/portable-team.ts` implement FR-001 against `data-model.md` → `PortableTeam.assets` as in plan step 1. Reject path traversal, links and executable conditions.
- [x] T005 [US1] In `src/application/exchange-workflow.ts` implement FR-002 and enforce `PortableTeam.assets` as in plan step 2. Export an allowlist of revision content only.

## US2 · Protect the previous state

- [x] T006 [US2] In `tests/exchange-workflows.test.ts` reproduce FR-003: a package has an unknown version, redirected asset or hidden grant, and I open the import preview. Assert that the invalid field is identified and no existing workflow changes.
- [ ] T007 [US2] In `src/presentation/designer/ImportPreview.tsx` complete FR-003 and FR-013 as in plan step 3. Cancel leaves the library unchanged.
- [x] T008 [US2] Exercise repeated and reopened observations for US1 and US2 in `tests/exchange-workflows.test.ts`. Compare subject, disposition and effects against SC-001, SC-002 and SC-010. Check redaction and isolation.

## US3 · Portability without authority

- [x] T009 [US3] In `tests/exchange-workflows.test.ts` add the SC-003 regression. Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.
- [ ] T010 [US3] Enforce FR-004 at the boundary of `src/presentation/designer/ImportPreview.tsx` and its owning operation in `src/application/exchange-workflow.ts`.

## US4 · Edit agents and step overrides

- [x] T011 [US4] Add a failing example in `tests/edit-assignments.test.ts` for FR-005 and FR-006. Assert that the scoring binding stays inherited and preview shows the effective instructions for each step.
- [x] T012 [US4] In `src/presentation/designer/reducer.ts` implement FR-005 against `data-model.md` → `AssignmentDraft.alternates` as in plan step 4. Keep role edits separate from step overrides.
- [ ] T013 [US4] In `src/presentation/designer/Inspector.tsx` implement FR-006 and enforce `AssignmentDraft.alternates` as in plan step 5. Preview inherited and resolved values.

## US5 · Refuse an invalid assignment

- [x] T014 [US5] In `tests/edit-assignments.test.ts` reproduce FR-007: a skill exceeds the role ceiling or an alternate repeats the primary, and I try to publish. Assert that an accessible error points to the affected control and the draft remains editable.
- [x] T015 [US5] In `src/application/preview-assignment.ts` complete FR-007 and FR-013 as in plan step 6. Return field pointers and make no provider calls.
- [x] T016 [US5] Exercise repeated and reopened observations for US4 and US5 in `tests/edit-assignments.test.ts`. Compare subject, disposition and effects against SC-004, SC-005 and SC-010. Check redaction and isolation.

## US6 · Reset inheritance

- [x] T017 [US6] In `tests/edit-assignments.test.ts` add the SC-006 regression. Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.
- [ ] T018 [US6] Enforce FR-008 at the boundary of `src/application/preview-assignment.ts` and its owning operation in `src/presentation/designer/Inspector.tsx`.

## US7 · Build teams by graph or keyboard

- [x] T019 [US7] Add a failing example in `tests/edit-routes.test.ts` for FR-009 and FR-010. Assert that both documents compile to the same route and keyboard focus stays on the edited step.
- [x] T020 [US7] In `src/presentation/designer/reducer.ts` implement FR-009 against `data-model.md` → `GraphEdit.edgeIds` as in plan step 7. Store coordinates outside execution data.
- [ ] T021 [US7] In `src/presentation/designer/StepList.tsx` implement FR-010 and enforce `GraphEdit.edgeIds` as in plan step 8. Support every action by keyboard.

## US8 · Block a broken route

- [x] T022 [US8] In `tests/edit-routes.test.ts` reproduce FR-011: I remove a required edge or connect an unbounded cycle, then preview and undo. Assert that the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs.
- [ ] T023 [US8] In `src/presentation/designer/GraphCanvas.tsx` complete FR-011 and FR-013 as in plan step 9. Convert compiler pointers into focusable diagnostics.
- [x] T024 [US8] Exercise repeated and reopened observations for US7 and US8 in `tests/edit-routes.test.ts`. Compare subject, disposition and effects against SC-007, SC-008 and SC-010. Check redaction and isolation.

## US9 · Reversible removal

- [x] T025 [US9] In `tests/edit-routes.test.ts` add the SC-009 regression. Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.
- [ ] T026 [US9] Enforce FR-012 at the boundary of `src/presentation/designer/GraphCanvas.tsx` and its owning operation in `src/presentation/designer/StepList.tsx`.

## Verification and handoff

- [x] T027 Run `specs/027-author-teams/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A17, A18, A19, A20 in `specs/027-author-teams/progress.md`.
- [x] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 prepare all fixtures. Each group runs primary behavior, protection and integration, then its additional boundary: T003–T010 exchange, T011–T018 assignments, T019–T026 routes. Routes extend the assignment reducer. T027–T028 require all nine stories. Keep tasks sequential within a group because they share fixtures and one acceptance boundary.
