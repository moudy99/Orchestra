# Tasks · Persist the selected run journal

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 024-select-run-owner. Record available evidence and baseline behavior in `specs/025-persist-run-state/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/025-persist-run-state/contracts/behavior.md` in `tests/persist-run-state.test.ts` and exercise the existing public boundary first.

## US1 · Persist the selected run journal

- [ ] T003 [US1] Add a failing example in `tests/persist-run-state.test.ts` for FR-001 and FR-002. Assert that restart restores the same receipt, cursor, counters and exactly one intent.
- [ ] T004 [US1] In `tests/journal-conformance.test.ts` implement FR-001 against `data-model.md` → `JournalVersion.schemaVersion`. Use the shared owner contract against the selected real adapter. Exercise two writers, rollback, lost notifications, missing artifact, version conflict and restore from a consistent backup.
- [ ] T005 [US1] In `src/adapters/journal/index.ts` implement FR-002 and enforce `data-model.md` → `JournalVersion.schemaVersion`. Implement only the approved authority behind the journal port. For T3 prove scoped entries and atomic transactions. For the local option use SQLite foreign keys, ordered migrations, unique receipt and effect keys and a writer transaction. Never install both.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/persist-run-state.test.ts` reproduce FR-003. Given a migration is interrupted or an unsupported newer schema is discovered, exercise the case where the owner attempts to reopen. Assert that writes stop and the last verified state remains recoverable.
- [ ] T007 [US2] In `src/application/recover.ts` complete FR-003 and FR-004. Verify owner identity, version, schema, last committed event and evidence before resuming. Rebuild projections, scan outstanding intents and require reconciliation for uncertain effects.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/persist-run-state.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Recovery without notification

- [ ] T009 [US3] In `tests/persist-run-state.test.ts` add the SC-004 regression. Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/recover.ts` and its owning operation in `src/adapters/journal/index.ts`. A restart must discover committed pending work even when the last notification was lost. Unsupported data must never be silently replaced.

## Verification and handoff

- [ ] T011 Run `specs/025-persist-run-state/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A07, A08, A14, A16 in `specs/025-persist-run-state/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
