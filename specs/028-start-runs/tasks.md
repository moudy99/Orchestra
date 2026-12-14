# Tasks · Recover drafts and start runs from the composer

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check the predecessors listed in `specs/028-start-runs/plan.md`. Record available evidence and baseline behavior in `specs/028-start-runs/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/028-start-runs/contracts/behavior.md` in `tests/recover-drafts.test.ts`, `tests/register-composer.test.ts` and `tests/capture-request.test.ts` and exercise the existing public boundary first.

## US1 · Recover unfinished editor work

- [ ] T003 [US1] Add a failing example in `tests/recover-drafts.test.ts` for FR-001 and FR-002. Assert that edit 8 remains dirty and can be restored or discarded explicitly.
- [ ] T004 [US1] In `src/presentation/designer/EditorPage.tsx` implement FR-001 against `data-model.md` → `EditorDraft.generation` as in plan step 1. Keep the last saved revision separate.
- [ ] T005 [US1] In `src/application/recover-draft.ts` implement FR-002 and enforce `EditorDraft.generation` as in plan step 2. Compare generation and parent before acknowledging any late save.

## US2 · Preserve both versions on conflict

- [ ] T006 [US2] In `tests/recover-drafts.test.ts` reproduce FR-003: a second window published a new parent while I was editing, and I return using Back and try to publish. Assert that a comparison preserves both versions and offers reapplication or a separate copy.
- [ ] T007 [US2] In `src/presentation/designer/Preview.tsx` complete FR-003 and FR-013 as in plan step 3. Test recovery after refresh, failed persistence and a stale parent.
- [ ] T008 [US2] Exercise repeated and reopened observations for US1 and US2 in `tests/recover-drafts.test.ts`. Compare subject, disposition and effects against SC-001, SC-002 and SC-010. Check redaction and isolation.

## US3 · Stale save responses

- [ ] T009 [US3] In `tests/recover-drafts.test.ts` add the SC-003 regression. Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.
- [ ] T010 [US3] Enforce FR-004 at the boundary of `src/presentation/designer/Preview.tsx` and its owning operation in `src/application/recover-draft.ts`.

## US4 · Register Orchestra beside the model picker

- [ ] T011 [US4] Add a failing example in `tests/register-composer.test.ts` for FR-005 and FR-006. Assert that one action is present and the original text, focus, attachments and model survive.
- [ ] T012 [US4] In `src/adapters/t3/surface.ts` implement FR-005 against `data-model.md` → `Contribution.surfaceId` as in plan step 4. Register and dispose once per surface.
- [ ] T013 [US4] In `src/presentation/composer/OrchestraAction.tsx` implement FR-006 and enforce `Contribution.surfaceId` as in plan step 5.

## US5 · Survive an unsupported host

- [ ] T014 [US5] In `tests/register-composer.test.ts` reproduce FR-007: the host build changes or registration is unsupported, and I reopen an existing and a new thread. Assert that ordinary chat still works and no alternate frontend is installed.
- [ ] T015 [US5] In `src/presentation/composer/FlowPicker.tsx` complete FR-007 and FR-013 as in plan step 6.
- [ ] T016 [US5] Exercise repeated and reopened observations for US4 and US5 in `tests/register-composer.test.ts`. Compare subject, disposition and effects against SC-004, SC-005 and SC-010. Check redaction and isolation.

## US6 · Project switch

- [ ] T017 [US6] In `tests/register-composer.test.ts` add the SC-006 regression. Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.
- [ ] T018 [US6] Enforce FR-008 at the boundary of `src/presentation/composer/FlowPicker.tsx` and its owning operation in `src/presentation/composer/OrchestraAction.tsx`.

## US7 · Submit exactly one team request

- [ ] T019 [US7] Add a failing example in `tests/capture-request.test.ts` for FR-009 and FR-010. Assert that one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance.
- [ ] T020 [US7] In `src/presentation/composer/StartReview.tsx` implement FR-009 against `data-model.md` → `Submission.draftGeneration` as in plan step 7.
- [ ] T021 [US7] In `src/application/submit.ts` implement FR-010 and enforce `Submission.draftGeneration` as in plan step 8.

## US8 · Refuse a stale start

- [ ] T022 [US8] In `tests/capture-request.test.ts` reproduce FR-011: a model is unavailable or the user switches threads during preflight, and the stale confirmation arrives. Assert that no work starts against the wrong project and unsent edits remain recoverable.
- [ ] T023 [US8] In `src/adapters/t3/surface.ts` complete FR-011 and FR-013. Claim the send exclusively as in plan step 9.
- [ ] T024 [US8] Exercise repeated and reopened observations for US7 and US8 in `tests/capture-request.test.ts`. Compare subject, disposition and effects against SC-007, SC-008 and SC-010. Check redaction and isolation.

## US9 · Composition keys

- [ ] T025 [US9] In `tests/capture-request.test.ts` add the SC-009 regression. Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.
- [ ] T026 [US9] Enforce FR-012 at the boundary of `src/adapters/t3/surface.ts` and its owning operation in `src/application/submit.ts`.

## Verification and handoff

- [ ] T027 Run `specs/028-start-runs/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A01, A02, A07, A18, A20 in `specs/028-start-runs/progress.md`.
- [ ] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 prepare all fixtures. Each group runs primary behavior, protection and integration, then its additional boundary: T003–T010 drafts, T011–T018 registration, T019–T026 submission. Registration follows drafts and submission follows registration. T027–T028 require all nine stories. Keep tasks sequential within a group because they share fixtures and one acceptance boundary.
