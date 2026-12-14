# Tasks · Budget work and bind roles to models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check the predecessors named in `plan.md`. Record available evidence and baseline behavior in `specs/021-bind-models/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/021-bind-models/contracts/behavior.md` in `tests/bind-models.test.ts` and exercise the existing public boundary first.

## US1 · Account for visits and active time

- [ ] T003 [US1] Add a failing example in `tests/bind-models.test.ts` for FR-001 and FR-002. Assert that the visit counts once and overlapping active time is counted once for the run.
- [ ] T004 [US1] In `src/domain/budget.ts` implement FR-001 against `Budget.visitCount`. Use trusted elapsed intervals in milliseconds. Sum their union for run time, exclude explicit human waits, preserve elapsed step time across fallbacks and reject invalid clock movement.
- [ ] T005 [US1] In `src/application/admit-work.ts` implement FR-002 and enforce `Budget.visitCount`. Check the frozen limits before each opening and dispatch. Pause at the 30-minute step or 240-minute active-run boundary for the starter. Track invocation count separately from visit count.

## US2 · Stop at an exhausted allowance

- [ ] T006 [US2] In `tests/bind-models.test.ts` reproduce FR-003. Given the next action would start visit 101 or time is exhausted, request a dispatch or fallback. Assert that no further work starts and the exhausted allowance is displayed.
- [ ] T007 [US2] In `src/application/recover.ts` complete FR-003 and FR-013 for the budget. Rebuild intervals from recorded opens and closes. Reconcile unknown in-flight time rather than granting extra credit. Test just before, exactly at and just after each limit with a fake clock.
- [ ] T008 [US2] Exercise repeated and reopened observations for US1 and US2 against SC-001, SC-002 and SC-010, including redaction and isolation.

## US3 · A precise boundary

- [ ] T009 [US3] Add the SC-003 regression. Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.
- [ ] T010 [US3] Enforce FR-004 at `src/application/recover.ts` and `src/application/admit-work.ts`. At a starter step or run limit, a new attempt stops even if a provider was just changed.

## US4 · Resolve role permissions and prompts

- [ ] T011 [US4] Add a failing example in `tests/bind-models.test.ts` for FR-005 and FR-006. Assert that each assignment displays its own effective model, prompt source and allowed tools.
- [ ] T012 [US4] In `src/adapters/t3/models.ts` implement FR-005 against `Binding.skillDigests`. Read a supplied capability inventory. Resolve instance and model by stable IDs and supported options. Reject missing model slots, unknown options and unresolved bindings.
- [ ] T013 [US4] In `src/domain/binding.ts` implement FR-006 and enforce `Binding.skillDigests`. Apply assignment overrides over role defaults. Intersect project policy, user grants, host capabilities, role ceiling and skill requirements. Never promote brief text to a system prompt.

## US5 · Refuse an unmet role capability

- [ ] T014 [US5] In `tests/bind-models.test.ts` reproduce FR-007. Given the host cannot deliver the system prompt or a skill requests a forbidden tool, check the role. Assert that the unmet capability is visible and no project context is sent.
- [ ] T015 [US5] In `src/application/preflight.ts` complete FR-007 and FR-013 for the binding. Resolve versioned AGENT.md, SYSTEM.md and scoped skill bytes from the approved library. Freeze effective digests and show grants before dispatch. Recheck revocation before every send.
- [ ] T016 [US5] Exercise repeated and reopened observations for US4 and US5 against SC-004, SC-005 and SC-010.

## US6 · Step isolation

- [ ] T017 [US6] Add the SC-006 regression. Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.
- [ ] T018 [US6] Enforce FR-008 at `src/application/preflight.ts` and `src/domain/binding.ts`. Changing the validation assignment does not change the scoring assignment or grant either of them additional tools.

## US7 · Switch models on proven capacity loss

- [ ] T019 [US7] Add a failing example in `tests/bind-models.test.ts` for FR-009 and FR-010. Assert that one new attempt receives the same approved input digests and the change is attributed.
- [ ] T020 [US7] In `src/adapters/t3/failures.ts` implement FR-009 against `Fallback.reason`. Translate trusted provider signals into typed capacity, permission, cancellation, incompatible input, uncertain delivery or unknown failure. Do not infer capacity from free-form report text.
- [ ] T021 [US7] In `src/domain/binding.ts` implement FR-010 and enforce `Fallback.reason`. Scan the pinned ordered candidates once, skipping previously used instance and model pairs. Require compatible capabilities, permitted destination and remaining budget. Preserve the logical effect key.

## US8 · Refuse an unsafe fallback

- [ ] T022 [US8] In `tests/bind-models.test.ts` reproduce FR-011. Given the primary was denied a tool or its write is uncertain, consider a fallback. Assert that no alternate receives data and the run shows the precise recovery action.
- [ ] T023 [US8] In `src/application/dispatch.ts` complete FR-011 and FR-013 for the fallback. Open a distinct thread and attempt on change. Link prior reason and actual identity. Retain earlier completed siblings and reject late results from the old attempt. Stop on exhaustion.
- [ ] T024 [US8] Exercise repeated and reopened observations for US7 and US8 against SC-007, SC-008 and SC-010.

## US9 · Exhausted alternatives

- [ ] T025 [US9] Add the SC-009 regression. Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.
- [ ] T026 [US9] Enforce FR-012 at `src/application/dispatch.ts` and `src/domain/binding.ts`. Stop with a visible capacity reason when all permitted alternatives are used. A change of provider never erases attempt history.

## Verification and handoff

- [ ] T027 Run `specs/021-bind-models/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A12, A13, A14, A17 in `specs/021-bind-models/progress.md`.
- [ ] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T010 establish the budget. T011–T018 bind roles. T019–T026 add fallback on both. T027–T028 require every story. Keep tasks sequential because they share fixtures and a single acceptance boundary.
