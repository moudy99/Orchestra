# Tasks · Verify a single durable execution owner

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 013-journal-transitions, 015-accept-results, 016-control-run. Record available evidence and baseline behavior in `specs/024-select-run-owner/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/024-select-run-owner/contracts/behavior.md` in `tests/select-run-owner.test.ts` and exercise the existing public boundary first.

## US1 · Verify a single durable execution owner

- [ ] T003 [US1] Add a failing example in `tests/select-run-owner.test.ts` for FR-001 and FR-002. Assert that the answer schedules a single plan and the effect has one accountable owner.
- [ ] T004 [US1] In `tests/support/owner-contract.ts` implement FR-001 against `data-model.md` → `OwnerProof.verdict`. Turn the in-memory conformance cases into a reusable harness for atomic receipts, conditional writes, ordered scans, stop barriers, contention and restart.
- [ ] T005 [US1] In `src/application/select-owner.ts` implement FR-002 and enforce `data-model.md` → `OwnerProof.verdict`. Prefer a proven durable T3 owner. Consider a local owner only with supported safe dispatch, lookup, cancellation, data access and trusted answers. Persist the selection per run and reject mid-run switches.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/select-run-owner.test.ts` reproduce FR-003. Given the host cannot prove transactions, cross-run locking or user identity, exercise the case where startup evaluates live execution. Assert that the unsupported route stays disabled and a missing capability is named.
- [ ] T007 [US2] In `docs/ARCHITECTURE.md` complete FR-003 and FR-004. Record a decision table with redacted evidence and recovery tradeoffs. Run cases against disposable candidates when authorized. If neither qualifies keep simulation available and disable writable execution.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/select-run-owner.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Independent verdicts

- [ ] T009 [US3] In `tests/select-run-owner.test.ts` add the SC-004 regression. Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `docs/ARCHITECTURE.md` and its owning operation in `src/application/select-owner.ts`. Execution support must be recorded independently of the native composer verdict. A partial demonstration cannot establish live readiness.

## Verification and handoff

- [ ] T011 Run `specs/024-select-run-owner/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A07, A08, A14 in `specs/024-select-run-owner/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
