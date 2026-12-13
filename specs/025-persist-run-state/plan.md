# Implementation plan · Persist the selected run journal

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A07, A08, A14, A16 · 2026-12-13. **Predecessors** — 024-select-run-owner. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

One atomic authority prevents event and intent drift. A second writable cache would create a competing source of truth.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `tests/journal-conformance.test.ts` — Use the shared owner contract against the selected real adapter. Exercise two writers, rollback, lost notifications, missing artifact, version conflict and restore from a consistent backup.
2. `src/adapters/journal/index.ts` — Implement only the approved authority behind the journal port. For T3 prove scoped entries and atomic transactions. For the local option use SQLite foreign keys, ordered migrations, unique receipt and effect keys and a writer transaction. Never install both.
3. `src/application/recover.ts` — Verify owner identity, version, schema, last committed event and evidence before resuming. Rebuild projections, scan outstanding intents and require reconciliation for uncertain effects.

## Integration checkpoint

Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/persist-run-state.test.ts`.

## Failure and recovery

Protect the identity and constraints in [JournalVersion.schemaVersion](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that writes stop and the last verified state remains recoverable. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/recover.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of JournalVersion defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A07, A08, A14, A16 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Production adapter work requires a positive owner proof. No fallback from a failed migration to an empty database.
