# Tasks · Switch models on proven capacity loss

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 014-claim-assignments, 021-budget-work, 022-bind-roles. Record available evidence and baseline behavior in `specs/023-fallback-models/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/023-fallback-models/contracts/behavior.md` in `tests/fallback-models.test.ts` and exercise the existing public boundary first.

## US1 · Switch models on proven capacity loss

- [ ] T003 [US1] Add a failing example in `tests/fallback-models.test.ts` for FR-001 and FR-002. Assert that one new attempt receives the same approved input digests and the change is attributed.
- [ ] T004 [US1] In `src/adapters/t3/failures.ts` implement FR-001 against `data-model.md` → `Fallback.reason`. Translate trusted provider signals into typed capacity, permission, cancellation, incompatible input, uncertain delivery or unknown failure. Do not infer capacity from free-form report text.
- [ ] T005 [US1] In `src/domain/binding.ts` implement FR-002 and enforce `data-model.md` → `Fallback.reason`. Scan the pinned ordered candidates once, skipping previously used instance and model pairs. Require compatible capabilities, permitted destination and remaining budget. Preserve the logical effect key.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/fallback-models.test.ts` reproduce FR-003. Given the primary was denied a tool or its write is uncertain, exercise the case where a fallback is considered. Assert that no alternate receives data and the run shows the precise recovery action.
- [ ] T007 [US2] In `src/application/dispatch.ts` complete FR-003 and FR-004. Open a distinct thread and attempt on change. Link prior reason and actual identity. Retain earlier completed siblings and reject late results from the old attempt. Stop on exhaustion.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/fallback-models.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Exhausted alternatives

- [ ] T009 [US3] In `tests/fallback-models.test.ts` add the SC-004 regression. Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/dispatch.ts` and its owning operation in `src/domain/binding.ts`. Stop with a visible capacity reason when all permitted alternatives are used. A change of provider must never erase attempt history.

## Verification and handoff

- [ ] T011 Run `specs/023-fallback-models/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A13, A17 in `specs/023-fallback-models/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
