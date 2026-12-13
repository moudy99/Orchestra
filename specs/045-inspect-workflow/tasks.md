# Tasks · Inspect the live Workflow tab

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 016-control-run, 043-project-run-events, 044-show-team-chat. Record available evidence and baseline behavior in `specs/045-inspect-workflow/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/045-inspect-workflow/contracts/behavior.md` in `tests/inspect-workflow.test.ts` and exercise the existing public boundary first.

## US1 · Inspect the live Workflow tab

- [ ] T003 [US1] Add a failing example in `tests/inspect-workflow.test.ts` for FR-001 and FR-002. Assert that prior evidence stays selected while both views agree on active work, head and remaining limits.
- [ ] T004 [US1] In `src/application/views.ts` implement FR-001 against `data-model.md` → `VisitView.visitId`. Project frozen labels, actual edges taken, active assignments, join counts, charged budgets and permitted commands. Link question and artifact IDs to the same committed version.
- [ ] T005 [US1] In `src/presentation/run/WorkflowView.tsx` implement FR-002 and enforce `data-model.md` → `VisitView.visitId`. Render path and keyboard list from the same snapshot. Separate selected history from current position. Offer authorized pause, resume, cancel and targeted retry with pending and refusal states.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/inspect-workflow.test.ts` reproduce FR-003. Given a pause is pending or a tester is missing, exercise the case where I open the join and request an unavailable action. Assert that the blocker names the outstanding assignment and no new action is sent.
- [ ] T007 [US2] In `src/presentation/run/VisitDetails.tsx` complete FR-003 and FR-004. Show each attempt, model transfer, remaining members and disposition. Share the question card with Chat. Test selection retention, long text, reduced motion and focus restoration.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/inspect-workflow.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Stable historic selection

- [ ] T009 [US3] In `tests/inspect-workflow.test.ts` add the SC-004 regression. Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/run/VisitDetails.tsx` and its owning operation in `src/presentation/run/WorkflowView.tsx`. Live activity must not move a user away from an earlier visit they deliberately selected.

## Verification and handoff

- [ ] T011 Run `specs/045-inspect-workflow/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A14, A20, A21 in `specs/045-inspect-workflow/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
