# Tasks · Build teams by graph or keyboard

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 035-compile-graph, 038-edit-assignments. Record available evidence and baseline behavior in `specs/039-edit-routes/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/039-edit-routes/contracts/behavior.md` in `tests/edit-routes.test.ts` and exercise the existing public boundary first.

## US1 · Build teams by graph or keyboard

- [ ] T003 [US1] Add a failing example in `tests/edit-routes.test.ts` for FR-001 and FR-002. Assert that both documents compile to the same route and keyboard focus stays on the edited step.
- [ ] T004 [US1] In `src/presentation/designer/reducer.ts` implement FR-001 against `data-model.md` → `GraphEdit.edgeIds`. Add typed insert, connect, disconnect, reorder, join, repeat and remove actions. Store coordinates outside execution data. Restore original nodes, ports, edges and selection on undo.
- [ ] T005 [US1] In `src/presentation/designer/StepList.tsx` implement FR-002 and enforce `data-model.md` → `GraphEdit.edgeIds`. Support all actions using keyboard controls and named fields. Show exact incoming reports, required join members, allowed conditions, return target, maximum visits and exit behavior.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/edit-routes.test.ts` reproduce FR-003. Given I remove a required edge or connect an unbounded cycle, exercise the case where I preview and then undo. Assert that the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs.
- [ ] T007 [US2] In `src/presentation/designer/GraphCanvas.tsx` complete FR-003 and FR-004. Bind the same actions to React Flow after UI proof. Convert compiler pointers into focusable diagnostics. Compare list and canvas results on identical input, 200 percent text size and a narrow viewport.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/edit-routes.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Reversible removal

- [ ] T009 [US3] In `tests/edit-routes.test.ts` add the SC-004 regression. Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/designer/GraphCanvas.tsx` and its owning operation in `src/presentation/designer/StepList.tsx`. Undoing deletion of a connected node must restore its identity, all incident edges and the selected keyboard control.

## Verification and handoff

- [ ] T011 Run `specs/039-edit-routes/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A19, A20 in `specs/039-edit-routes/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
