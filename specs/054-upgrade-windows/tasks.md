# Tasks · Recover installation and upgrades

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 025-persist-run-state, 047-browse-history, 053-install-windows. Record available evidence and baseline behavior in `specs/054-upgrade-windows/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/054-upgrade-windows/contracts/behavior.md` in `tests/upgrade-windows.test.ts` and exercise the existing public boundary first.

## US1 · Recover installation and upgrades

- [ ] T003 [US1] Add a failing example in `tests/upgrade-windows.test.ts` for FR-001 and FR-002. Assert that one contribution remains and every retained report opens with its original digest.
- [ ] T004 [US1] In `installer/windows/preflight.ts` implement FR-001 against `data-model.md` → `Upgrade.stage`. Invalidate stale host proof on reconnect, acquire a lifecycle lock and quiesce owned work. Reconcile any uncertain writer before permitting data changes.
- [ ] T005 [US1] In `installer/windows/upgrade.ts` implement FR-002 and enforce `data-model.md` → `Upgrade.stage`. Verify an openable consistent backup. Apply ordered migrations once, atomically switch the payload reference and record each stage. Restore old data only when no newer writes would be lost.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/upgrade-windows.test.ts` reproduce FR-003. Given T3 changes incompatibly or migration stops halfway, exercise the case where the profile is reopened. Assert that new work is suspended and recoverable data and ordinary chat are preserved.
- [ ] T007 [US2] In `installer/windows/repair.ts` complete FR-003 and FR-004. Compare actual registration and manifest, recover from each interruption and reopen incompatible data read-only. Verify no T3 downgrade or channel change and preserve a forward-repair path.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/upgrade-windows.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Forward repair

- [ ] T009 [US3] In `tests/upgrade-windows.test.ts` add the SC-004 regression. Write one valid post-upgrade record, fail verification and compare the retained data with the old snapshot. Require forward repair before new work.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `installer/windows/repair.ts` and its owning operation in `installer/windows/upgrade.ts`. A recovery path must preserve newer evidence when a database rollback would erase work committed after activation.

## Verification and handoff

- [ ] T011 Run `specs/054-upgrade-windows/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A02, A08, A24 in `specs/054-upgrade-windows/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
