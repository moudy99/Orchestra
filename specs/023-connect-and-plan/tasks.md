# Tasks · Connect agents, clarify scope and plan work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check the predecessors named in `plan.md`. Record available evidence and baseline behavior in `specs/023-connect-and-plan/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/023-connect-and-plan/contracts/behavior.md` in `tests/connect-and-plan.test.ts` and exercise the existing public boundary first.

## US1 · Connect a verified T3 assignment

- [ ] T003 [US1] Add a failing example in `tests/connect-and-plan.test.ts` for FR-001 and FR-002. Assert that both thread identities and actual models are recorded and the report digest matches.
- [ ] T004 [US1] In `src/adapters/t3/assignment.ts` implement FR-001 against `HostTurn.turnRef`. Use the supported interface proved by 001. Map project or compatible thread, workspace, allowed mode, separate prompt channel, brief, typed returns and model options. Fail preflight on unsupported guarantees.
- [ ] T005 [US1] In `src/adapters/t3/events.ts` implement FR-002 and enforce `HostTurn.turnRef`. Translate host progress and terminal events with source identity. Account for host retries and schema corrections in one ledger. Map optional question responses to the trusted answer path only with actor proof.

## US2 · Refuse an ambiguous completion

- [ ] T006 [US2] In `tests/connect-and-plan.test.ts` reproduce FR-003. Given T3 retries an interrupted operation or an answer lacks authenticated ownership, deliver an ambiguous completion. Assert that the run pauses for reconciliation and neither a repeated effect nor approval is accepted.
- [ ] T007 [US2] In `src/entrypoints/t3.ts` complete FR-003 and FR-013 for the host turn. Inject one selected journal and dispatcher. Keep host Effect and Schema values at the edge. Dispose listeners on disconnect, reconcile before retry and test two fake roles before authorized read-only trials.
- [ ] T008 [US2] Exercise repeated and reopened observations for US1 and US2 against SC-001, SC-002 and SC-010, including redaction and isolation.

## US3 · Disconnect and retry

- [ ] T009 [US3] Add the SC-003 regression. Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.
- [ ] T010 [US3] Enforce FR-004 at `src/entrypoints/t3.ts` and `src/adapters/t3/events.ts`. A reconnect correlates each trusted result with its original attempt. Unknown actual model identity is never displayed as verified.

## US4 · Clarify requirements across drafts

- [ ] T011 [US4] Add a failing example in `tests/connect-and-plan.test.ts` for FR-005 and FR-006. Assert that D2 shows the new criterion, what changed and no repeated question about uniqueness.
- [ ] T012 [US4] In `src/domain/requirements.ts` implement FR-005 against `Draft.criteria`. Distinguish answered items, unresolved decisions and explicit assumptions. Compare criteria by stable ID and produce added, changed and removed sets. Keep questions for the user separate from agent reports.
- [ ] T013 [US4] In `src/application/interview.ts` implement FR-006 and enforce `Draft.criteria`. Provide the Analyst with the original request, allowed context and prior answers. Persist requirements.md per visit. Atomically supersede the previous question when the new draft is linked.

## US5 · Refuse an obsolete answer

- [ ] T014 [US5] In `tests/connect-and-plan.test.ts` reproduce FR-007. Given an earlier tab presents D1 after D2 was issued, answer the obsolete question. Assert that D2 remains current and no approval or planning action is accepted.
- [ ] T015 [US5] In `src/application/answer.ts` complete FR-007 and FR-013 for the draft. Route approve and revise through the trusted decision. Reject a stale digest, blank feedback or unresolved scope. Recover the same question after reopening and apply visit limits to repeated interviews.
- [ ] T016 [US5] Exercise repeated and reopened observations for US4 and US5 against SC-004, SC-005 and SC-010.

## US6 · Change visibility

- [ ] T017 [US6] Add the SC-006 regression. Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.
- [ ] T018 [US6] Enforce FR-008 at `src/application/answer.ts` and `src/application/interview.ts`. A removed criterion is shown before approval. A previous answer never silently approves the new scope.

## US7 · Turn approved scope into a plan

- [ ] T019 [US7] Add a failing example in `tests/connect-and-plan.test.ts` for FR-009 and FR-010. Assert that each criterion is mapped, R1 is required once and advisory R2 is visible outside required work.
- [ ] T020 [US7] In `src/adapters/contracts/plan.ts` implement FR-009 against `Plan.tasks`. Decode task IDs, allowed paths, dependencies, expected outcomes and verification instructions. Require parent and scope hashes and keep planned commands inert.
- [ ] T021 [US7] In `src/domain/plan.ts` implement FR-010 and enforce `Plan.tasks`. Check exact correction coverage and complete criterion coverage, including explicit carried-forward evidence. Topologically order with stable tie-breaking and report a concrete cycle or missing dependency.

## US8 · Refuse an invalid plan

- [ ] T022 [US8] In `tests/connect-and-plan.test.ts` reproduce FR-011. Given a task depends on itself, omits R1 or expands scope, finalize the plan. Assert that the prior plan and approved draft survive and implementation remains blocked.
- [ ] T023 [US8] In `src/application/record-plan.ts` complete FR-011 and FR-013 for the plan. Build the scoped handoff, render plan.md, verify publication and reserve implementation only on successful commit. Route material scope expansion back to a new user decision.
- [ ] T024 [US8] Exercise repeated and reopened observations for US7 and US8 against SC-007, SC-008 and SC-010.

## US9 · Exact correction coverage

- [ ] T025 [US9] Add the SC-009 regression. Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.
- [ ] T026 [US9] Enforce FR-012 at `src/application/record-plan.ts` and `src/domain/plan.ts`. An advisory finding stays visible for context and never becomes mandatory implementation work.

## Verification and handoff

- [ ] T027 Run `specs/023-connect-and-plan/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A04, A05, A06, A08, A13, A17 in `specs/023-connect-and-plan/progress.md`.
- [ ] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T010 connect a verified assignment. T011–T018 clarify scope. T019–T026 plan the approved scope. T027–T028 require all nine stories. Keep tasks sequential.
