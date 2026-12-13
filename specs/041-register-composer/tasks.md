# Tasks · Register Orchestra beside the model picker

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 033-finalize-run, 040-recover-drafts. Record available evidence and baseline behavior in `specs/041-register-composer/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/041-register-composer/contracts/behavior.md` in `tests/register-composer.test.ts` and exercise the existing public boundary first.

## US1 · Register Orchestra beside the model picker

- [ ] T003 [US1] Add a failing example in `tests/register-composer.test.ts` for FR-001 and FR-002. Assert that one action is present and the original text, focus, attachments and model survive.
- [ ] T004 [US1] In `src/adapters/t3/surface.ts` implement FR-001 against `data-model.md` → `Contribution.surfaceId`. Require a positive 001 registration verdict for the connected pair. Bind registration and disposal through the supported contribution contract. Prevent duplicate listeners across remount and project changes.
- [ ] T005 [US1] In `src/presentation/composer/OrchestraAction.tsx` implement FR-002 and enforce `data-model.md` → `Contribution.surfaceId`. Expose keyboard accessible Off, Choosing and Ready states beside model controls. Scope opt-in to the current project and thread. Preserve host-owned draft and provider selection.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/register-composer.test.ts` reproduce FR-003. Given the host build changes or registration is unsupported, exercise the case where I reopen an existing and a new thread. Assert that ordinary chat still works and no alternate frontend is installed.
- [ ] T007 [US2] In `src/presentation/composer/FlowPicker.tsx` complete FR-003 and FR-004. Offer the starter, recent revisions, search and Create. Return to the original thread and restore focus on dismissal. Verify no duplicate action after restart or removal.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/register-composer.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Project switch

- [ ] T009 [US3] In `tests/register-composer.test.ts` add the SC-004 regression. Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/composer/FlowPicker.tsx` and its owning operation in `src/presentation/composer/OrchestraAction.tsx`. Opting into Orchestra for one thread must not silently activate it in another project or intercept ordinary chat there.

## Verification and handoff

- [ ] T011 Run `specs/041-register-composer/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01, A02, A20 in `specs/041-register-composer/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
