# Tasks · Claim and dispatch one assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites. 009-correlate-results, 013-journal-transitions. Record available evidence and baseline behavior in `specs/014-claim-assignments/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/014-claim-assignments/contracts/behavior.md` in `tests/claim-assignments.test.ts` and exercise the existing public boundary first.

## US1 · Claim and dispatch one assignment

- [ ] T003 [US1] Add a failing example in `tests/claim-assignments.test.ts` for FR-001 and FR-002. Assert that one attempt obtains the claim and one provider request is observed.
- [ ] T004 [US1] In `src/application/ports/dispatch.ts` implement FR-001 against `data-model.md` → `Attempt.status`. Describe the accepted, rejected, result and uncertain outcomes. Pass a scoped assignment and stable effect key. Inject a fake dispatcher with controlled delivery and a call counter.
- [ ] T005 [US1] In `src/application/dispatch.ts` implement FR-002 and enforce `data-model.md` → `Attempt.status`. Claim one intent conditionally, recheck the barrier and grants, record sending, dispatch outside the transaction and persist the external reference when available.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/claim-assignments.test.ts` introduce the FR-003 counterexample with the transport disconnects after submission but before acknowledgement. Assert that the operation is marked uncertain and zero blind resends occur.
- [ ] T007 [US2] In `src/application/recover.ts` complete FR-003 and FR-004. Release only a proven unsent claim. Look up sent work by its original key. Adopt known results, pause an unknown writer and reject a superseded claim token.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/claim-assignments.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## Verification and handoff

- [ ] T009 Run `specs/014-claim-assignments/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A08 in `specs/014-claim-assignments/progress.md`.
- [ ] T010 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 require both stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
