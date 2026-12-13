# Tasks · Submit exactly one team request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 012-start-run, 022-bind-roles, 041-register-composer. Record available evidence and baseline behavior in `specs/042-capture-request/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/042-capture-request/contracts/behavior.md` in `tests/capture-request.test.ts` and exercise the existing public boundary first.

## US1 · Submit exactly one team request

- [ ] T003 [US1] Add a failing example in `tests/capture-request.test.ts` for FR-001 and FR-002. Assert that one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance.
- [ ] T004 [US1] In `src/presentation/composer/StartReview.tsx` implement FR-001 against `data-model.md` → `Submission.draftGeneration`. Display pinned workflow, fallback destinations, grant summary, workspace and unresolved warnings. Require explicit confirmation. Preserve multiline and composition-key behavior.
- [ ] T005 [US1] In `src/application/submit.ts` implement FR-002 and enforce `data-model.md` → `Submission.draftGeneration`. Issue one stable request key and choose exactly one supported delivery path. Recheck grant, project, selected revision and attachment identity at acceptance. Resolve unknown responses by receipt.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/capture-request.test.ts` reproduce FR-003. Given a model is unavailable or the user switches threads during preflight, exercise the case where the stale confirmation arrives. Assert that no work starts against the wrong project and unsent edits remain recoverable.
- [ ] T007 [US2] In `src/adapters/t3/surface.ts` complete FR-003 and FR-004. Verify exclusive send handling. Disable Orchestra submission if the host cannot claim the send once. Compare Off mode, IME, double Enter, edited text, changed thread and rejected start.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/capture-request.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Composition keys

- [ ] T009 [US3] In `tests/capture-request.test.ts` add the SC-004 regression. Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/adapters/t3/surface.ts` and its owning operation in `src/application/submit.ts`. Composing text or creating a newline must not submit work. Only a deliberate Send may claim the draft.

## Verification and handoff

- [ ] T011 Run `specs/042-capture-request/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01, A07, A20 in `specs/042-capture-request/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
