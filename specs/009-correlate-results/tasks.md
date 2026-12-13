# Tasks · Correlate replies to the active attempt

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites. 008-decode-reports. Record available evidence and baseline behavior in `specs/009-correlate-results/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/009-correlate-results/contracts/behavior.md` in `tests/correlate-results.test.ts` and exercise the existing public boundary first.

## US1 · Correlate replies to the active attempt

- [ ] T003 [US1] Add a failing example in `tests/correlate-results.test.ts` for FR-001 and FR-002. Assert that one result is eligible for acceptance and the second delivery returns the existing disposition.
- [ ] T004 [US1] In `src/adapters/contracts/delivery.ts` implement FR-001 against `data-model.md` → `Delivery.eventId`. Decode the provider event independently of its payload and look up the trusted dispatch mapping by source and external reference. Treat self-reported model identity as unverified.
- [ ] T005 [US1] In `src/domain/correlation.ts` implement FR-002 and enforce `data-model.md` → `Delivery.eventId`. Compare the entire assignment tuple, active head where required and ordered parent digests. Distinguish current, duplicate, conflicting replay, stale and unattributed.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/correlate-results.test.ts` introduce the FR-003 counterexample with A1 was superseded or a parent digest differs. Assert that it is classified as stale with zero progress on H2.
- [ ] T007 [US2] In `src/application/classify-result.ts` complete FR-003 and FR-004. Return a typed receipt proposal for current evidence, expose only safe metadata for rejected events and leave cursor mutation to the transaction owner. Test cross-project collisions.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/correlate-results.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## Verification and handoff

- [ ] T009 Run `specs/009-correlate-results/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A05, A10 in `specs/009-correlate-results/progress.md`.
- [ ] T010 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 require both stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
