# JournalVersion contract · 025-persist-run-state

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The authoritative rule for `JournalVersion.schemaVersion` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a run has an open question, pending effect and linked artifact | the selected owner shuts down immediately after committing the answer | restart restores the same receipt, cursor, counters and exactly one intent |
| US2 | a migration is interrupted or an unsupported newer schema is discovered | the owner attempts to reopen | writes stop and the last verified state remains recoverable |

**US3 · Recovery without notification** — A restart must discover committed pending work even when the last notification was lost. Unsupported data must never be silently replaced. Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.

**Inputs** — ownerId, ownerVersion, schemaVersion, projectId, runId, version, sequence. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/adapters/journal/index.ts` owns the central operation. `src/application/recover.ts` completes the boundary. Verify owner identity, version, schema, last committed event and evidence before resuming. Rebuild projections, scan outstanding intents and require reconciliation for uncertain effects.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
