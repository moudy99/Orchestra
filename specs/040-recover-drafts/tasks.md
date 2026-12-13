# Tasks · Recover unfinished editor work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 036-manage-library, 039-edit-routes. Record available evidence and baseline behavior in `specs/040-recover-drafts/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/040-recover-drafts/contracts/behavior.md` in `tests/recover-drafts.test.ts` and exercise the existing public boundary first.

## US1 · Recover unfinished editor work

- [ ] T003 [US1] Add a failing example in `tests/recover-drafts.test.ts` for FR-001 and FR-002. Assert that edit 8 remains dirty and can be restored or discarded explicitly.
- [ ] T004 [US1] In `src/presentation/designer/EditorPage.tsx` implement FR-001 against `data-model.md` → `EditorDraft.generation`. Render saved, dirty, validating, saving, conflict and failed states. Keep the last saved revision separate. Confirm destructive navigation and restore focus after returning.
- [ ] T005 [US1] In `src/application/recover-draft.ts` implement FR-002 and enforce `data-model.md` → `EditorDraft.generation`. Scope local recovery to actor, project and workflow. Persist edits independently of published history. Compare generation and parent before acknowledging any late save.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/recover-drafts.test.ts` reproduce FR-003. Given a second window published a new parent while I was editing, exercise the case where I return using Back and try to publish. Assert that a comparison preserves both versions and offers reapplication or a separate copy.
- [ ] T007 [US2] In `src/presentation/designer/Preview.tsx` complete FR-003 and FR-004. Run the shared compiler with synthetic successes, refusals, loops and join delays. Show paths and exhaustion reasons. Test recovery after refresh, failed persistence and a stale parent.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/recover-drafts.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Stale save responses

- [ ] T009 [US3] In `tests/recover-drafts.test.ts` add the SC-004 regression. Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/designer/Preview.tsx` and its owning operation in `src/application/recover-draft.ts`. An older save failure received after a successful newer save must not make the current draft dirty again.

## Verification and handoff

- [ ] T011 Run `specs/040-recover-drafts/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A20 in `specs/040-recover-drafts/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
