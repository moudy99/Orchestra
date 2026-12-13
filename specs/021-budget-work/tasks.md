# Tasks · Account for visits and active time

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 014-claim-assignments, 016-control-run, 020-bound-corrections. Record available evidence and baseline behavior in `specs/021-budget-work/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/021-budget-work/contracts/behavior.md` in `tests/budget-work.test.ts` and exercise the existing public boundary first.

## US1 · Account for visits and active time

- [ ] T003 [US1] Add a failing example in `tests/budget-work.test.ts` for FR-001 and FR-002. Assert that the visit counts once and overlapping active time is counted once for the run.
- [ ] T004 [US1] In `src/domain/budget.ts` implement FR-001 against `data-model.md` → `Budget.visitCount`. Use trusted elapsed intervals in milliseconds. Sum their union for run time, exclude explicit human waits, preserve elapsed step time across fallbacks and reject invalid clock movement.
- [ ] T005 [US1] In `src/application/admit-work.ts` implement FR-002 and enforce `data-model.md` → `Budget.visitCount`. Check the frozen limits before each opening and dispatch. Pause at the 30-minute step or 240-minute active-run boundary for the starter. Track invocation count separately from visit count.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/budget-work.test.ts` reproduce FR-003. Given the next action would start visit 101 or time is exhausted, exercise the case where a dispatch or fallback is requested. Assert that no further work starts and the exhausted allowance is displayed.
- [ ] T007 [US2] In `src/application/recover.ts` complete FR-003 and FR-004. Rebuild intervals from recorded opens and closes. Reconcile unknown in-flight time rather than granting extra credit. Test just before, exactly at and just after each limit with a fake clock.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/budget-work.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · A precise boundary

- [ ] T009 [US3] In `tests/budget-work.test.ts` add the SC-004 regression. Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/recover.ts` and its owning operation in `src/application/admit-work.ts`. At a starter step or run limit, a new attempt must stop even if a provider was just changed.

## Verification and handoff

- [ ] T011 Run `specs/021-budget-work/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A12, A14 in `specs/021-budget-work/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
