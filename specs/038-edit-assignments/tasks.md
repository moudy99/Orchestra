# Tasks · Edit agents and step overrides

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 022-bind-roles, 036-manage-library. Record available evidence and baseline behavior in `specs/038-edit-assignments/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/038-edit-assignments/contracts/behavior.md` in `tests/edit-assignments.test.ts` and exercise the existing public boundary first.

## US1 · Edit agents and step overrides

- [ ] T003 [US1] Add a failing example in `tests/edit-assignments.test.ts` for FR-001 and FR-002. Assert that the scoring binding stays inherited and preview shows the effective instructions for each step.
- [ ] T004 [US1] In `src/presentation/designer/reducer.ts` implement FR-001 against `data-model.md` → `AssignmentDraft.alternates`. Represent role edits separately from step overrides. Keep undo history keyed by stable IDs. Resetting an override restores inheritance without mutating the base role.
- [ ] T005 [US1] In `src/presentation/designer/Inspector.tsx` implement FR-002 and enforce `data-model.md` → `AssignmentDraft.alternates`. Add accessible controls for names, separate system text, ordered skill references, tool ceiling, report kind, primary model and editable fallback sequence. Preview inherited and resolved values.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/edit-assignments.test.ts` reproduce FR-003. Given a skill exceeds the role ceiling or an alternate repeats the primary, exercise the case where I try to publish. Assert that an accessible error points to the affected control and the draft remains editable.
- [ ] T007 [US2] In `src/application/preview-assignment.ts` complete FR-003 and FR-004. Call the shared binding and compiler policies on synthetic assignments. Return field pointers for blank prompts, duplicate candidates, unknown skills and access conflicts. Make no provider calls.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/edit-assignments.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Reset inheritance

- [ ] T009 [US3] In `tests/edit-assignments.test.ts` add the SC-004 regression. Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/preview-assignment.ts` and its owning operation in `src/presentation/designer/Inspector.tsx`. Resetting a step override must restore only that step’s inherited settings without changing the role default or sibling assignments.

## Verification and handoff

- [ ] T011 Run `specs/038-edit-assignments/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A20 in `specs/038-edit-assignments/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
