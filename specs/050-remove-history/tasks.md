# Tasks · Remove selected inactive history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 047-browse-history, 049-export-evidence. Record available evidence and baseline behavior in `specs/050-remove-history/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/050-remove-history/contracts/behavior.md` in `tests/remove-history.test.ts` and exercise the existing public boundary first.

## US1 · Remove selected inactive history

- [ ] T003 [US1] Add a failing example in `tests/remove-history.test.ts` for FR-001 and FR-002. Assert that only its exclusive owned evidence is removed and the shared artifact still verifies.
- [ ] T004 [US1] In `src/domain/retention.ts` implement FR-001 against `data-model.md` → `RemovalIntent.exclusiveIds`. Partition active, referenced, unknown and exclusively owned records. Preserve worktrees, user files, exports and other project roots. Require explicit confirmation tied to the preview.
- [ ] T005 [US1] In `src/application/remove-history.ts` implement FR-002 and enforce `data-model.md` → `RemovalIntent.exclusiveIds`. Recheck membership, version, activity and reference counts. Tombstone eligible records before unlinking only verified owned paths. Journal progress for interrupted cleanup.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/remove-history.test.ts` reproduce FR-003. Given a selected run becomes active or a directory is redirected after preview, exercise the case where I confirm the old selection. Assert that cleanup stops before touching protected files and the changed inventory is shown.
- [ ] T007 [US2] In `src/presentation/run/RemovalPreview.tsx` complete FR-003 and FR-004. Display exactly what remains and why. Verify cancellation, a shared artifact, a resumed run, external path replacement and retry after one unlink failure in a temporary root.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/remove-history.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Cleanup interruption

- [ ] T009 [US3] In `tests/remove-history.test.ts` add the SC-004 regression. Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/run/RemovalPreview.tsx` and its owning operation in `src/application/remove-history.ts`. Rerunning a partially completed removal must only finish the previously authorized inventory and preserve newly shared evidence.

## Verification and handoff

- [ ] T011 Run `specs/050-remove-history/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A16, A23, A25 in `specs/050-remove-history/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
