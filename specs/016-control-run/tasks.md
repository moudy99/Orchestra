# Tasks · Pause, resume and cancel safely

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check prerequisites including 015-accept-results. Record available evidence and baseline behavior in `specs/016-control-run/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/016-control-run/contracts/behavior.md` in `tests/control-run.test.ts` and exercise the existing public boundary first.

## US1 · Pause, resume and cancel safely

- [x] T003 [US1] Add a failing example in `tests/control-run.test.ts` for FR-001 and FR-002. Assert that completed evidence is retained and only missing eligible work resumes.
- [x] T004 [US1] In `src/domain/control.ts` implement FR-001 against `data-model.md` → `Barrier.mode`. Define allowed transitions and idempotent responses for repeated controls. Require owner authority and expected version. Cancellation dominates pause and prevents later resume.
- [x] T005 [US1] In `src/application/control.ts` implement FR-002 and enforce `data-model.md` → `Barrier.mode`. Commit the barrier before requesting external stops. Collect acknowledgements by key. Revalidate lease, grants, budget, pending questions and head before resuming the verified cursor.

## US2 · Protect the previous state

- [x] T006 [US2] In `tests/control-run.test.ts` reproduce FR-003. Given a writer is still running, exercise the case where cancellation races a late success and a resume. Assert that no new work is scheduled and cancellation completes only after effects are reconciled.
- [x] T007 [US2] In `src/application/recover.ts` complete FR-003 and FR-004. Reconstruct unsettled operations after restart. Preserve late evidence without advancing cancelled runs. Keep an uncertain writer visible until its effect is accounted for.
- [x] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/control-run.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Stop takes precedence

- [x] T009 [US3] In `tests/control-run.test.ts` add the SC-004 regression. Race pause, resume and cancel with the same version. Reopen while stopping and prove no post-barrier dispatch and no premature lease transfer.
- [x] T010 [US3] Enforce FR-005 at the boundary of `src/application/recover.ts` and its owning operation in `src/application/control.ts`. A pending cancellation takes priority over a concurrent resume. An unsettled writer remains visible until its outcome is known.

## Verification and handoff

- [x] T011 Run `specs/016-control-run/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A08, A14 in `specs/016-control-run/progress.md`.
- [x] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
