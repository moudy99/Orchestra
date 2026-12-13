# Tasks · Produce a verified final report

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 010-store-artifacts, 011-scope-handoffs, 032-exercise-team. Record available evidence and baseline behavior in `specs/033-finalize-run/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/033-finalize-run/contracts/behavior.md` in `tests/finalize-run.test.ts` and exercise the existing public boundary first.

## US1 · Produce a verified final report

- [ ] T003 [US1] Add a failing example in `tests/finalize-run.test.ts` for FR-001 and FR-002. Assert that one final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation.
- [ ] T004 [US1] In `src/domain/completion.ts` implement FR-001 against `data-model.md` → `FinalIndex.artifacts`. Reconcile all criteria, review clearance, tester membership, issue dispositions and unsettled operations. Reject missing verification even when the summary claims success.
- [ ] T005 [US1] In `src/application/finalize.ts` implement FR-002 and enforce `data-model.md` → `FinalIndex.artifacts`. Render final-report.md and a machine-readable index from verified facts. Link the immutable outputs and terminal event atomically under a stable finalization key.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/finalize-run.test.ts` reproduce FR-003. Given a required report was removed or an accepted issue lacks affirmative recheck evidence, exercise the case where the Reporter asks to complete. Assert that completion pauses without a false success and identifies the missing proof.
- [ ] T007 [US2] In `src/adapters/artifacts/final-report.ts` complete FR-003 and FR-004. Build safe references with unknown cost explicitly represented. Reopen corrupted and missing artifacts as unavailable after completion without rewriting history.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/finalize-run.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Historical integrity

- [ ] T009 [US3] In `tests/finalize-run.test.ts` add the SC-004 regression. Remove a verified report after completion, reload and compare terminal event count, missing reference and absence of any automatic replacement.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/adapters/artifacts/final-report.ts` and its owning operation in `src/application/finalize.ts`. Removing evidence after completion must show that it is unavailable without changing the historical terminal decision.

## Verification and handoff

- [ ] T011 Run `specs/033-finalize-run/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A10, A11, A16, A17 in `specs/033-finalize-run/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
