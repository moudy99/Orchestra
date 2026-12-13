# Tasks · Remove Orchestra without disturbing T3

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 050-remove-history, 053-install-windows, 054-upgrade-windows. Record available evidence and baseline behavior in `specs/055-uninstall-windows/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/055-uninstall-windows/contracts/behavior.md` in `tests/uninstall-windows.test.ts` and exercise the existing public boundary first.

## US1 · Remove Orchestra without disturbing T3

- [ ] T003 [US1] Add a failing example in `tests/uninstall-windows.test.ts` for FR-001 and FR-002. Assert that the control is gone and my T3 session, reports, worktree and updater survive.
- [ ] T004 [US1] In `installer/windows/inventory.ts` implement FR-001 against `data-model.md` → `Uninstall.dataChoice`. Compare registration identity, current file targets and owned payload inventory. Reject ambiguous links and unknown files. List retained reports and user work separately.
- [ ] T005 [US1] In `installer/windows/uninstall.ts` implement FR-002 and enforce `data-model.md` → `Uninstall.dataChoice`. Stop only owned workers, reconcile uncertain writes, unregister the exact contribution and remove verified owned payloads. Delegate optional evidence removal to the existing confirmed policy.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/uninstall-windows.test.ts` reproduce FR-003. Given a writer is unsettled or an owned location now points elsewhere, exercise the case where uninstall reaches that resource. Assert that it stops safely, leaves unknown data intact and identifies the remaining item.
- [ ] T007 [US2] In `installer/windows/verify-removal.ts` complete FR-003 and FR-004. Rerun after partial removal. Compare ordinary chat, settings, profile state, updater and dirty paths to baseline. Surface any leftover resource without expanding cleanup.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/uninstall-windows.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Keep data by default

- [ ] T009 [US3] In `tests/uninstall-windows.test.ts` add the SC-004 regression. Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `installer/windows/verify-removal.ts` and its owning operation in `installer/windows/uninstall.ts`. Cancelling a data-removal choice must leave reports and their references readable independently of the integration.

## Verification and handoff

- [ ] T011 Run `specs/055-uninstall-windows/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A23, A25 in `specs/055-uninstall-windows/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
