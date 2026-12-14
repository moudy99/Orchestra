# Run ownership contract · 022-own-runs

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The authoritative rules for `OwnerProof.verdict`, `JournalVersion.schemaVersion` and `Frame.protocol` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a candidate preserves receipts, events and pending work across restart | a committed answer and an interrupted effect are recovered | the answer schedules a single plan and the effect has one accountable owner |
| US2 | the host cannot prove transactions, cross-run locking or user identity | startup evaluates live execution | the unsupported route stays disabled and a missing capability is named |
| US4 | a run has an open question, pending effect and linked artifact | the selected owner shuts down immediately after committing the answer | restart restores the same receipt, cursor, counters and exactly one intent |
| US5 | a migration is interrupted or an unsupported newer schema is discovered | the owner attempts to reopen | writes stop and the last verified state remains recoverable |
| US7 | the owner decision selected local execution and a verified T3 bridge exists | the client reconnects after an accepted command | the original receipt and missing events are recovered without a second dispatch |
| US8 | a remote peer, unsupported protocol, forged actor or oversized message is presented | the connection attempts a command | no project data is read and no work is scheduled |

**US3 · Independent verdicts** — Hosts lacking a cross-run lease or actor evidence each fail naming the exact capability, recorded apart from the composer verdict.

**US6 · Recovery without notification** — Restart finds committed pending work after a lost notification. Older snapshots migrate twice with the same receipts. Newer unsupported data reopens read-only, bytes unchanged.

**US9 · Transport fragmentation** — Fragmented or combined frames decode to the exact command count. An oversized declared length is refused before allocation. A rejected peer sees no private response.

**Inputs** — The fields of OwnerProof, JournalVersion and Frame. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/select-owner.ts` for the owner, `src/adapters/journal/index.ts` with `src/application/recover.ts` for the journal, and `src/adapters/windows/bridge.ts` with `src/entrypoints/local.ts` for the local channel.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
