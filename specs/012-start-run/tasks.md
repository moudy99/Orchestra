# Tasks · Freeze a run at submission

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check prerequisites including 007-approve-scope, 010-store-artifacts. Record available evidence and baseline behavior in `specs/012-start-run/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/012-start-run/contracts/behavior.md` in `tests/start-run.test.ts` and exercise the existing public boundary first.

## US1 · Freeze a run at submission

- [x] T003 [US1] Add a failing example in `tests/start-run.test.ts` for FR-001 and FR-002. Assert that one run pins revision 3 and H0 with one pending interview.
- [x] T004 [US1] In `src/adapters/contracts/start.ts` implement FR-001 against `data-model.md` → `Start.requestId`. Reject unknown fields and unverified attachments. Normalize object key order, preserve ordered arrays, reject nonfinite values and hash the versioned request.
- [x] T005 [US1] In `src/application/start.ts` implement FR-002 and enforce `data-model.md` → `Start.requestId`. Resolve revision, bindings, skill and prompt digests, consent, budgets, workspace and trusted actor. Use one fake transaction for receipt, immutable snapshot, initial event and interview intent.

## US2 · Protect the previous state

- [x] T006 [US2] In `tests/start-run.test.ts` reproduce FR-003. Given the request is retried after F changes, exercise the case where the original key is reused with different inputs. Assert that the original run stays unchanged and a conflict explains why a new key is needed.
- [x] T007 [US2] In `tests/support/run-store.ts` complete FR-003 and FR-004. Implement an isolated transactional fake with compare-and-set and rollback. Race two starts and mutate the latest template after commit. Compare original receipt before recalculating preflight.
- [x] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/start-run.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · A deliberate second run

- [x] T009 [US3] In `tests/start-run.test.ts` add the SC-004 regression. Publish revision 4 after revision 3 was accepted. Retry the original and separately submit a new request. Assert two distinct run IDs and no third interview.
- [x] T010 [US3] Enforce FR-005 at the boundary of `tests/support/run-store.ts` and its owning operation in `src/application/start.ts`. A new request key must allow a new run after the original operation settles. The original retry must still return its first revision.

## Verification and handoff

- [x] T011 Run `specs/012-start-run/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A07, A18 in `specs/012-start-run/progress.md`.
- [x] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
