# Tasks · Claim and dispatch one assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 009-correlate-results, 013-journal-transitions. Record available evidence and baseline behavior in `specs/014-claim-assignments/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/014-claim-assignments/contracts/behavior.md` in `tests/claim-assignments.test.ts` and exercise the existing public boundary first.

## US1 · Claim and dispatch one assignment

- [ ] T003 [US1] Add a failing example in `tests/claim-assignments.test.ts` for FR-001 and FR-002. Assert that one attempt obtains the claim and one provider request is observed.
- [ ] T004 [US1] In `src/application/ports/dispatch.ts` implement FR-001 against `data-model.md` → `Attempt.status`. Describe the accepted, rejected, result and uncertain outcomes. Pass a scoped assignment and stable effect key. Inject a fake dispatcher with controlled delivery and a call counter.
- [ ] T005 [US1] In `src/application/dispatch.ts` implement FR-002 and enforce `data-model.md` → `Attempt.status`. Claim one intent conditionally, recheck the barrier and grants, record sending, dispatch outside the transaction and persist the external reference when available.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/claim-assignments.test.ts` reproduce FR-003. Given the transport disconnects after submission but before acknowledgement, exercise the case where another worker takes over. Assert that the operation is marked uncertain and zero blind resends occur.
- [ ] T007 [US2] In `src/application/recover.ts` complete FR-003 and FR-004. Release only a proven unsent claim. Look up sent work by its original key. Adopt known results, pause an unknown writer and reject a superseded claim token.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/claim-assignments.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Expired ownership

- [ ] T009 [US3] In `tests/claim-assignments.test.ts` add the SC-004 regression. Expire a proven unsent claim and grant a replacement. Resume the first worker. Count zero requests from the superseded token and exactly one from its replacement.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/recover.ts` and its owning operation in `src/application/dispatch.ts`. A worker whose claim was replaced cannot send or finalize the replacement worker’s operation.

## Verification and handoff

- [ ] T011 Run `specs/014-claim-assignments/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A08 in `specs/014-claim-assignments/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
