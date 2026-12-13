# Tasks · Configure team defaults and grants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 022-bind-roles, 036-manage-library, 043-project-run-events. Record available evidence and baseline behavior in `specs/051-configure-project/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/051-configure-project/contracts/behavior.md` in `tests/configure-project.test.ts` and exercise the existing public boundary first.

## US1 · Configure team defaults and grants

- [ ] T003 [US1] Add a failing example in `tests/configure-project.test.ts` for FR-001 and FR-002. Assert that new P runs preview the new choices while Q and historical runs retain their original values.
- [ ] T004 [US1] In `src/domain/settings.ts` implement FR-001 against `data-model.md` → `ProjectSettings.revision`. Validate defaults against the authorized project catalog, finite caps and supported capabilities. Resolve effective settings from project, role and explicit step choices under the grant ceiling.
- [ ] T005 [US1] In `src/application/update-settings.ts` implement FR-002 and enforce `data-model.md` → `ProjectSettings.revision`. Save with an expected version and opaque credential references only. Apply new defaults to future starts. Revalidate reduced grants immediately before pending work.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/configure-project.test.ts` reproduce FR-003. Given a required provider disappears or access is revoked during an active run, exercise the case where the next action is checked. Assert that new disclosure is prevented and the user sees which binding needs attention.
- [ ] T007 [US2] In `src/presentation/designer/ProjectSettings.tsx` complete FR-003 and FR-004. Show destination, access and budget differences. Keep Orchestra off until explicitly selected. Exercise revoked providers, stale settings windows and loss of access without exposing raw keys.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/configure-project.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Different project, same provider

- [ ] T009 [US3] In `tests/configure-project.test.ts` add the SC-004 regression. Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/designer/ProjectSettings.tsx` and its owning operation in `src/application/update-settings.ts`. A provider authorized for one project must remain unavailable to another until explicitly approved there.

## Verification and handoff

- [ ] T011 Run `specs/051-configure-project/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A13, A17, A20, A22 in `specs/051-configure-project/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
