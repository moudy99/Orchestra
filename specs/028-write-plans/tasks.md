# Tasks · Turn approved scope into a plan

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 017-score-reviews, 019-validate-defects, 027-interview-user. Record available evidence and baseline behavior in `specs/028-write-plans/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/028-write-plans/contracts/behavior.md` in `tests/write-plans.test.ts` and exercise the existing public boundary first.

## US1 · Turn approved scope into a plan

- [ ] T003 [US1] Add a failing example in `tests/write-plans.test.ts` for FR-001 and FR-002. Assert that each criterion is mapped, R1 is required once and advisory R2 is visible outside required work.
- [ ] T004 [US1] In `src/adapters/contracts/plan.ts` implement FR-001 against `data-model.md` → `Plan.tasks`. Decode task IDs, allowed paths, dependencies, expected outcomes and verification instructions. Require parent and scope hashes and keep planned commands inert.
- [ ] T005 [US1] In `src/domain/plan.ts` implement FR-002 and enforce `data-model.md` → `Plan.tasks`. Check exact correction coverage and complete criterion coverage, including explicit carried-forward evidence. Topologically order with stable tie-breaking and report a concrete cycle or missing dependency.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/write-plans.test.ts` reproduce FR-003. Given a task depends on itself, omits R1 or expands scope, exercise the case where Planner attempts to finalize the plan. Assert that the prior plan and approved draft survive and implementation remains blocked.
- [ ] T007 [US2] In `src/application/record-plan.ts` complete FR-003 and FR-004. Build the scoped handoff, render plan.md, verify publication and reserve implementation only on successful commit. Route material scope expansion back to a new user decision.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/write-plans.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Exact correction coverage

- [ ] T009 [US3] In `tests/write-plans.test.ts` add the SC-004 regression. Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/record-plan.ts` and its owning operation in `src/domain/plan.ts`. An advisory finding may be visible for context but must not become mandatory implementation work.

## Verification and handoff

- [ ] T011 Run `specs/028-write-plans/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A04, A06 in `specs/028-write-plans/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
