# Tasks · Route reviewed findings

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites. 008-decode-reports, 013-journal-transitions. Record available evidence and baseline behavior in `specs/017-score-reviews/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/017-score-reviews/contracts/behavior.md` in `tests/score-reviews.test.ts` and exercise the existing public boundary first.

## US1 · Route reviewed findings

- [ ] T003 [US1] Add a failing example in `tests/score-reviews.test.ts` for FR-001 and FR-002. Assert that one batch contains only R2 and R3 in review order and R1 stays visible.
- [ ] T004 [US1] In `src/adapters/contracts/scores.ts` implement FR-001 against `data-model.md` → `Evaluation.scores`. Require a score and nonblank rationale with an evidence reference per ID. Test 0, 5, 5.1, 10, negative, over 10 and nonnumeric values.
- [ ] T005 [US1] In `src/domain/decisions.ts` implement FR-002 and enforce `data-model.md` → `Evaluation.scores`. Extract exact coverage without breaking the existing simulator. Delete each received ID from the expected set once. Filter in original order with strict greater-than-five. Only an explicitly empty review permits an empty score set.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/score-reviews.test.ts` introduce the FR-003 counterexample with a finding is missing, repeated or from another revision. Assert that no correction or tester group opens and the missing evidence is identified.
- [ ] T007 [US2] In `src/application/record-scores.ts` complete FR-003 and FR-004. Persist dispositions and parent report digest together. Propose one correction batch or a clear outcome to the transition owner. Pause incomplete coverage and preserve the original review.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/score-reviews.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## Verification and handoff

- [ ] T009 Run `specs/017-score-reviews/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A06, A09 in `specs/017-score-reviews/progress.md`.
- [ ] T010 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 require both stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
