# Tasks · Own and persist each run durably

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check the predecessors named in `plan.md`. Record available evidence and baseline behavior in `specs/022-own-runs/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/022-own-runs/contracts/behavior.md` in `tests/own-runs.test.ts` and exercise the existing public boundary first.

## US1 · Verify a single durable execution owner

- [ ] T003 [US1] Add a failing example in `tests/own-runs.test.ts` for FR-001 and FR-002. Assert that the answer schedules a single plan and the effect has one accountable owner.
- [ ] T004 [US1] In `tests/support/owner-contract.ts` implement FR-001 against `OwnerProof.verdict`. Build a reusable harness for atomic receipts, conditional writes, ordered scans, stop barriers, contention and restart.
- [ ] T005 [US1] In `src/application/select-owner.ts` implement FR-002 and enforce `OwnerProof.verdict`. Prefer a proven durable T3 owner. Consider a local owner only with supported safe dispatch, lookup, cancellation, data access and trusted answers. Persist the selection per run and reject mid-run switches.

## US2 · Refuse an unproven host

- [ ] T006 [US2] In `tests/own-runs.test.ts` reproduce FR-003. Given the host cannot prove transactions, cross-run locking or user identity, evaluate live execution at startup. Assert that the unsupported route stays disabled and a missing capability is named.
- [ ] T007 [US2] In `docs/ARCHITECTURE.md` complete FR-003 and FR-013 for the owner. Record a decision table with redacted evidence. Run cases against disposable candidates when authorized. If neither qualifies keep simulation available and disable writable execution.
- [ ] T008 [US2] Exercise repeated and reopened observations for US1 and US2 against SC-001, SC-002 and SC-010, including redaction and isolation.

## US3 · Independent verdicts

- [ ] T009 [US3] Add the SC-003 regression. Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.
- [ ] T010 [US3] Enforce FR-004 at `docs/ARCHITECTURE.md` and `src/application/select-owner.ts`. Execution support is recorded independently of the native composer verdict. A partial demonstration cannot establish live readiness.

## US4 · Persist the selected run journal

- [ ] T011 [US4] Add a failing example in `tests/own-runs.test.ts` for FR-005 and FR-006. Assert that restart restores the same receipt, cursor, counters and exactly one intent.
- [ ] T012 [US4] In `tests/journal-conformance.test.ts` implement FR-005 against `JournalVersion.schemaVersion`. Use the shared owner contract against the selected real adapter. Exercise two writers, rollback, lost notifications, missing artifact, version conflict and restore from a consistent backup.
- [ ] T013 [US4] In `src/adapters/journal/index.ts` implement FR-006 and enforce `JournalVersion.schemaVersion`. Implement only the approved authority behind the journal port. For T3 prove scoped entries and atomic transactions. For the local option use SQLite foreign keys, ordered migrations, unique receipt and effect keys and a writer transaction. Never install both.

## US5 · Keep the last verified journal

- [ ] T014 [US5] In `tests/own-runs.test.ts` reproduce FR-007. Given a migration is interrupted or an unsupported newer schema is discovered, attempt to reopen. Assert that writes stop and the last verified state remains recoverable.
- [ ] T015 [US5] In `src/application/recover.ts` complete FR-007 and FR-013 for the journal. Verify owner identity, version, schema, last committed event and evidence before resuming. Rebuild projections, scan outstanding intents and require reconciliation for uncertain effects.
- [ ] T016 [US5] Exercise repeated and reopened observations for US4 and US5 against SC-004, SC-005 and SC-010.

## US6 · Recovery without notification

- [ ] T017 [US6] Add the SC-006 regression. Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.
- [ ] T018 [US6] Enforce FR-008 at `src/application/recover.ts` and `src/adapters/journal/index.ts`. A restart discovers committed pending work even when the last notification was lost. Unsupported data is never silently replaced.

## US7 · Connect a local owner when required

- [ ] T019 [US7] If the owner decision selected the host owner, record US7–US9 and T019–T026 as inapplicable in progress.md and skip them. Otherwise add a failing example in `tests/own-runs.test.ts` for FR-009 and FR-010. Assert that the original receipt and missing events are recovered without a second dispatch.
- [ ] T020 [US7] In `src/adapters/windows/frames.ts` implement FR-009 against `Frame.protocol`. Bound incoming messages before allocation. Decode four-byte little-endian length plus strict UTF-8 JSON up to 1 MiB. Test partial reads, combined frames, malformed encoding and truncated payloads.
- [ ] T021 [US7] In `src/adapters/windows/bridge.ts` implement FR-010 and enforce `Frame.protocol`. Require supported host bridging, a local-only per-user pipe, access checks and verified session identity. Recheck project authorization per request, revoke streams on disconnect and transfer artifacts by bounded ID reads.

## US8 · Refuse an untrusted connection

- [ ] T022 [US8] In `tests/own-runs.test.ts` reproduce FR-011. Present a remote peer, unsupported protocol, forged actor or oversized message and attempt a command. Assert that no project data is read and no work is scheduled.
- [ ] T023 [US8] In `src/entrypoints/local.ts` complete FR-011 and FR-013 for the connection. Wire a single per-user owner with the existing command, snapshot, receipt and subscription boundaries. Bound replay buffers and refresh on gaps.
- [ ] T024 [US8] Exercise repeated and reopened observations for US7 and US8 against SC-007, SC-008 and SC-010.

## US9 · Transport fragmentation

- [ ] T025 [US9] Add the SC-009 regression. Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.
- [ ] T026 [US9] Enforce FR-012 at `src/entrypoints/local.ts` and `src/adapters/windows/bridge.ts`. Splitting a valid message across reads creates one command. A rejected peer sees no private response.

## Verification and handoff

- [ ] T027 Run `specs/022-own-runs/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A03, A04, A07, A08, A14, A16, A17, A21 in `specs/022-own-runs/progress.md`.
- [ ] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T010 settle the owner. T011–T018 persist the journal on that owner. T019–T026 apply only to the local route. T027–T028 require every applicable story. Keep tasks sequential.
