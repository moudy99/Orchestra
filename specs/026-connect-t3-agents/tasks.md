# Tasks · Connect a verified T3 assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 001-t3-integration (require the relevant verified capability for live work), 022-bind-roles, 023-fallback-models, 025-persist-run-state. Record available evidence and baseline behavior in `specs/026-connect-t3-agents/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/026-connect-t3-agents/contracts/behavior.md` in `tests/connect-t3-agents.test.ts` and exercise the existing public boundary first.

## US1 · Connect a verified T3 assignment

- [ ] T003 [US1] Add a failing example in `tests/connect-t3-agents.test.ts` for FR-001 and FR-002. Assert that both thread identities and actual models are recorded and the report digest matches.
- [ ] T004 [US1] In `src/adapters/t3/assignment.ts` implement FR-001 against `data-model.md` → `HostTurn.turnRef`. Use the supported interface proved by 001. Map project or compatible thread, workspace, allowed mode, separate prompt channel, brief, typed returns and model options. Fail preflight on unsupported guarantees.
- [ ] T005 [US1] In `src/adapters/t3/events.ts` implement FR-002 and enforce `data-model.md` → `HostTurn.turnRef`. Translate host progress and terminal events with source identity. Account for host retries and schema corrections in one ledger. Map optional question responses to the trusted answer path only with actor proof.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/connect-t3-agents.test.ts` reproduce FR-003. Given T3 retries an interrupted operation or an answer lacks authenticated ownership, exercise the case where the adapter receives an ambiguous completion. Assert that the run pauses for reconciliation and neither a repeated effect nor approval is accepted.
- [ ] T007 [US2] In `src/entrypoints/t3.ts` complete FR-003 and FR-004. Inject one selected journal and dispatcher. Keep host Effect and Schema values at the edge. Dispose listeners on disconnect, reconcile before retry and test two fake roles before authorized read-only trials.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/connect-t3-agents.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Disconnect and retry

- [ ] T009 [US3] In `tests/connect-t3-agents.test.ts` add the SC-004 regression. Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/entrypoints/t3.ts` and its owning operation in `src/adapters/t3/events.ts`. A reconnect must correlate each trusted result with its original attempt. Unknown actual model identity cannot be displayed as verified.

## Verification and handoff

- [ ] T011 Run `specs/026-connect-t3-agents/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A04, A08, A13, A17 in `specs/026-connect-t3-agents/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
