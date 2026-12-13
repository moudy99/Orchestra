# Tasks · Manage saved teams

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 035-compile-graph. Record available evidence and baseline behavior in `specs/036-manage-library/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/036-manage-library/contracts/behavior.md` in `tests/manage-library.test.ts` and exercise the existing public boundary first.

## US1 · Manage saved teams

- [ ] T003 [US1] Add a failing example in `tests/manage-library.test.ts` for FR-001 and FR-002. Assert that the picker lists one restored copy with the same identity and old runs show their original names.
- [ ] T004 [US1] In `src/domain/library.ts` implement FR-001 against `data-model.md` → `LibraryEntry.normalizedName`. Define lifecycle rules and name conflicts, including restore collisions. Protect the starter from in-place changes. A duplicate receives a new workflow identity and preserved role references.
- [ ] T005 [US1] In `src/application/library.ts` implement FR-002 and enforce `data-model.md` → `LibraryEntry.normalizedName`. Use expected parent when publishing, compile the revision and atomically update the project index. Return conflict details without overwriting either draft. Archive referenced items instead of deleting history.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/manage-library.test.ts` reproduce FR-003. Given another editor publishes first or a trimmed name collides, exercise the case where I save the stale draft. Assert that the current revision survives and I can compare changes or save a separate copy.
- [ ] T007 [US2] In `src/presentation/designer/Library.tsx` complete FR-003 and FR-004. Provide search, active and archived lists, compare and copy actions. Show affected drafts and runs. Test two windows, long names, refresh and Back with a fake client.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/manage-library.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Restore conflicts

- [ ] T009 [US3] In `tests/manage-library.test.ts` add the SC-004 regression. Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/designer/Library.tsx` and its owning operation in `src/application/library.ts`. Restoring an archived team must never replace a newer workflow with the same normalized name.

## Verification and handoff

- [ ] T011 Run `specs/036-manage-library/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A20, A22 in `specs/036-manage-library/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
