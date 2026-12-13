# Tasks · Approve one requirements draft

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check the existing v1 baseline. No feature prerequisites. Record available evidence and baseline behavior in `specs/007-approve-scope/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/007-approve-scope/contracts/behavior.md` in `tests/approve-scope.test.ts` and exercise the existing public boundary first.

## US1 · Approve one requirements draft

- [x] T003 [US1] Add a failing example in `tests/approve-scope.test.ts` for FR-001 and FR-002. Assert that one planning action is reserved and both replies identify it.
- [x] T004 [US1] In `src/adapters/contracts/answer.ts` implement FR-001 against `data-model.md` → `Answer.choice`. Decode a strict versioned command. Reject identity, permissions, unknown fields and unsafe versions. Derive the actor and project from the trusted session.
- [x] T005 [US1] In `src/domain/approval.ts` implement FR-002 and enforce `data-model.md` → `Answer.choice`. Compare actor, project, run, open question, version and digest. Return denied, stale, incomplete or the next interview or plan intent keyed by run and question.

## US2 · Protect the previous state

- [x] T006 [US2] In `tests/approve-scope.test.ts` reproduce FR-003. Given a second tab still shows D1 or a report claims approval, exercise the case where that answer arrives after D2 replaced D1. Assert that Q2 stays open, no action is reserved and the owner can still revise D2.
- [x] T007 [US2] In `src/application/answer.ts` complete FR-003 and FR-004. Look up the actor-scoped receipt before checking version. Compare request digest, then atomically close Q2, save the answer and reserve one intent. Inject a rollback in a copy-on-write fake.
- [x] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/approve-scope.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Revision feedback

- [x] T009 [US3] In `tests/approve-scope.test.ts` add the SC-004 regression. Race different request keys at version 8. Commit one answer and reject the stale loser. Inject failure after reserving the action and require a complete rollback.
- [x] T010 [US3] Enforce FR-005 at the boundary of `src/application/answer.ts` and its owning operation in `src/domain/approval.ts`. Reject whitespace-only revision requests. A valid revision closes Q2 and opens one Analyst visit without approving D2.

## Verification and handoff

- [x] T011 Run `specs/007-approve-scope/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A04, A05, A07 in `specs/007-approve-scope/progress.md`.
- [x] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
