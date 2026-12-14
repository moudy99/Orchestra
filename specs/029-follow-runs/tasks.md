# Tasks · Follow live runs and configure project defaults

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check the predecessors listed in `specs/029-follow-runs/plan.md`. Record available evidence and baseline behavior in `specs/029-follow-runs/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/029-follow-runs/contracts/behavior.md` in `tests/show-team-chat.test.ts`, `tests/inspect-workflow.test.ts` and `tests/configure-project.test.ts` and exercise the existing public boundary first.

## US1 · Follow specialists in the original chat

- [x] T003 [US1] Add a failing example in `tests/show-team-chat.test.ts` for FR-001 and FR-002. Assert that the current attempt remains selected and each tester retains its own history and final response.
- [ ] T004 [US1] In `src/presentation/run/ChatActivity.tsx` implement FR-001 against `data-model.md` → `ChatActivity.actualModel` as in plan step 1.
- [ ] T005 [US1] In `src/presentation/run/QuestionCard.tsx` implement FR-002 and enforce `ChatActivity.actualModel` as in plan step 2.

## US2 · Close a stale answer

- [x] T006 [US2] In `tests/show-team-chat.test.ts` reproduce FR-003: a second tab answers an open question, and I submit the old card or reconnect. Assert that the stale action closes without another answer and my scroll and unsent feedback survive.
- [ ] T007 [US2] In `src/adapters/t3/surface.ts` complete FR-003 and FR-013 as in plan step 3.
- [x] T008 [US2] Exercise repeated and reopened observations for US1 and US2 in `tests/show-team-chat.test.ts`. Compare subject, disposition and effects against SC-001, SC-002 and SC-010. Check redaction and isolation.

## US3 · Two surfaces, one answer

- [x] T009 [US3] In `tests/show-team-chat.test.ts` add the SC-003 regression. Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.
- [ ] T010 [US3] Enforce FR-004 at the boundary of `src/adapters/t3/surface.ts` and its owning operation in `src/presentation/run/QuestionCard.tsx`.

## US4 · Inspect the live Workflow tab

- [x] T011 [US4] Add a failing example in `tests/inspect-workflow.test.ts` for FR-005 and FR-006. Assert that prior evidence stays selected while graph and list agree on active work, head and remaining limits.
- [x] T012 [US4] In `src/application/views.ts` implement FR-005 against `data-model.md` → `VisitView.visitId` as in plan step 4.
- [ ] T013 [US4] In `src/presentation/run/WorkflowView.tsx` implement FR-006 and enforce `VisitView.visitId` as in plan step 5.

## US5 · Block an unavailable action

- [x] T014 [US5] In `tests/inspect-workflow.test.ts` reproduce FR-007: a pause is pending or a tester is missing, and I open the join and request an unavailable action. Assert that the blocker names the outstanding assignment and no new action is sent.
- [ ] T015 [US5] In `src/presentation/run/VisitDetails.tsx` complete FR-007 and FR-013 as in plan step 6.
- [x] T016 [US5] Exercise repeated and reopened observations for US4 and US5 in `tests/inspect-workflow.test.ts`. Compare subject, disposition and effects against SC-004, SC-005 and SC-010. Check redaction and isolation.

## US6 · Stable historic selection

- [x] T017 [US6] In `tests/inspect-workflow.test.ts` add the SC-006 regression. Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.
- [ ] T018 [US6] Enforce FR-008 at the boundary of `src/presentation/run/VisitDetails.tsx` and its owning operation in `src/presentation/run/WorkflowView.tsx`.

## US7 · Configure team defaults and grants

- [x] T019 [US7] Add a failing example in `tests/configure-project.test.ts` for FR-009 and FR-010. Assert that new P runs preview the new choices while Q and historical runs retain their original values.
- [x] T020 [US7] In `src/domain/settings.ts` implement FR-009 against `data-model.md` → `ProjectSettings.revision` as in plan step 7.
- [x] T021 [US7] In `src/application/update-settings.ts` implement FR-010 and enforce `ProjectSettings.revision` as in plan step 8.

## US8 · Stop disclosure after revocation

- [x] T022 [US8] In `tests/configure-project.test.ts` reproduce FR-011: a required provider disappears or access is revoked during an active run, and the next action is checked. Assert that new disclosure is prevented and the user sees which binding needs attention.
- [ ] T023 [US8] In `src/presentation/designer/ProjectSettings.tsx` complete FR-011 and FR-013 as in plan step 9.
- [x] T024 [US8] Exercise repeated and reopened observations for US7 and US8 in `tests/configure-project.test.ts`. Compare subject, disposition and effects against SC-007, SC-008 and SC-010. Check redaction and isolation.

## US9 · Different project, same provider

- [x] T025 [US9] In `tests/configure-project.test.ts` add the SC-009 regression. Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.
- [ ] T026 [US9] Enforce FR-012 at the boundary of `src/presentation/designer/ProjectSettings.tsx` and its owning operation in `src/application/update-settings.ts`.

## Verification and handoff

- [x] T027 Run `specs/029-follow-runs/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A04, A13, A14, A17, A20, A21, A22 in `specs/029-follow-runs/progress.md`.
- [x] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 prepare all fixtures. Each group runs primary behavior, protection and integration, then its additional boundary: T003–T010 chat, T011–T018 Workflow tab, T019–T026 settings. The Workflow tab follows chat because it shares the question card. T027–T028 require all nine stories. Keep tasks sequential within a group because they share fixtures and one acceptance boundary.
