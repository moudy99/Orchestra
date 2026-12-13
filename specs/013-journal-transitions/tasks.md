# Tasks · Commit ordered state transitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites. 012-start-run. Record available evidence and baseline behavior in `specs/013-journal-transitions/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/013-journal-transitions/contracts/behavior.md` in `tests/journal-transitions.test.ts` and exercise the existing public boundary first.

## US1 · Commit ordered state transitions

- [ ] T003 [US1] Add a failing example in `tests/journal-transitions.test.ts` for FR-001 and FR-002. Assert that version 5 ends at event 11 with exactly one receipt and action.
- [ ] T004 [US1] In `src/application/ports/journal.ts` implement FR-001 against `data-model.md` → `Transition.expectedVersion`. Declare read and compare-and-commit operations over plain records. Scope request receipts to project and actor. Keep effect execution outside the callback.
- [ ] T005 [US1] In `src/application/run.ts` implement FR-002 and enforce `data-model.md` → `Transition.expectedVersion`. Fold accepted events deterministically. Increment version once per commit and sequence once per event. Record the old cursor and next intents in the same compare-and-set.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/journal-transitions.test.ts` introduce the FR-003 counterexample with two workers act on version 4 or a write fails midway. Assert that no partial cursor, event, counter or reservation becomes visible.
- [ ] T007 [US2] In `tests/support/run-store.ts` complete FR-003 and FR-004. Extend the shared fake with failure injection before each mutation. Replay committed events from sequence zero and compare cursor, counters, question and pending effects against stored state.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/journal-transitions.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## Verification and handoff

- [ ] T009 Run `specs/013-journal-transitions/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A07, A08, A14 in `specs/013-journal-transitions/progress.md`.
- [ ] T010 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 require both stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
