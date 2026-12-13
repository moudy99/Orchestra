# Tasks · Bound correction rounds

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check prerequisites including 016-control-run, 017-score-reviews, 019-validate-defects. Record available evidence and baseline behavior in `specs/020-bound-corrections/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/020-bound-corrections/contracts/behavior.md` in `tests/bound-corrections.test.ts` and exercise the existing public boundary first.

## US1 · Bound correction rounds

- [x] T003 [US1] Add a failing example in `tests/bound-corrections.test.ts` for FR-001 and FR-002. Assert that one round is charged once and both issues receive one attempt.
- [x] T004 [US1] In `src/domain/progress.ts` implement FR-001 against `data-model.md` → `Correction.canonicalIds`. Compare proposed charges against the pinned starter limits of 3 review, 3 QA, 5 combined and 2 per issue. Check every limit before applying any increment.
- [x] T005 [US1] In `src/application/request-correction.ts` implement FR-002 and enforce `data-model.md` → `Correction.canonicalIds`. Atomically record the batch, charge one total and one source round, increment each affected issue once and queue one Planner intent. Hold on unresolved or unverified progress.

## US2 · Protect the previous state

- [x] T006 [US2] In `tests/bound-corrections.test.ts` reproduce FR-003. Given a previously charged defect returns under an alias after restart, exercise the case where a third attempt is requested for it. Assert that the run pauses with its history and no new round or planning action is written.
- [x] T007 [US2] In `tests/support/correction-history.ts` complete FR-003 and FR-004. Replay review 3/4, QA 3/4, total 5/6 and per-issue 2/3. Vary aliases, mixed batches, repeated callbacks and restart. Confirm no partial charges on refusal.
- [x] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/bound-corrections.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Shared exhaustion

- [x] T009 [US3] In `tests/bound-corrections.test.ts` add the SC-004 regression. Use three prior review rounds and two QA rounds. Reject another QA round even when its category has room. Compare every counter before and after.
- [x] T010 [US3] Enforce FR-005 at the boundary of `tests/support/correction-history.ts` and its owning operation in `src/application/request-correction.ts`. Alternating review and tester fixes must not reset the shared limit. Refusing a round must consume none of the remaining allowances.

## Verification and handoff

- [x] T011 Run `specs/020-bound-corrections/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A09, A11, A12 in `specs/020-bound-corrections/progress.md`.
- [x] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
