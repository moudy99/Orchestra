# Tasks · Settle verified work once

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 011-scope-handoffs, 014-claim-assignments. Record available evidence and baseline behavior in `specs/015-accept-results/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/015-accept-results/contracts/behavior.md` in `tests/accept-results.test.ts` and exercise the existing public boundary first.

## US1 · Settle verified work once

- [ ] T003 [US1] Add a failing example in `tests/accept-results.test.ts` for FR-001 and FR-002. Assert that one settlement and one legal next intent exist.
- [ ] T004 [US1] In `src/application/receive.ts` implement FR-001 against `data-model.md` → `Settlement.sourceEventId`. Classify the delivery against the trusted mapping, validate the report contract, resolve input parents and stage verified artifacts without holding a transaction open.
- [ ] T005 [US1] In `src/domain/settlement.ts` implement FR-002 and enforce `data-model.md` → `Settlement.sourceEventId`. Evaluate eligibility again against current head, attempt, barrier and required evidence. Return a legal outcome or quarantine reason. Never accept a model-supplied next cursor.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/accept-results.test.ts` reproduce FR-003. Given a file is missing or cancellation wins while evidence is staged, exercise the case where the result reaches the commit boundary. Assert that no next work opens and staged evidence is recoverable.
- [ ] T007 [US2] In `src/application/run.ts` complete FR-003 and FR-004. Settle the attempt, save the delivery receipt, link evidence and append the decision and permitted next intents atomically. Race a cancellation and a duplicate reply against commit.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/accept-results.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Receipt after interruption

- [ ] T009 [US3] In `tests/accept-results.test.ts` add the SC-004 regression. Interrupt immediately after the transition commits. Replay with the same evidence and count one receipt, one artifact link and one next intent.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/run.ts` and its owning operation in `src/domain/settlement.ts`. After acceptance but before notification, a repeated delivery must return its recorded outcome without scheduling more work.

## Verification and handoff

- [ ] T011 Run `specs/015-accept-results/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A05, A08, A10 in `specs/015-accept-results/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
