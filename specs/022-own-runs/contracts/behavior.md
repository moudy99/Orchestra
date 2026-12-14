# Run ownership contract · 022-own-runs

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The rules for `OwnerProof.verdict`, `JournalVersion.schemaVersion` and `Frame.protocol` are in the data model.

**Scenario matrix** — Each user story in the [spec](../spec.md) states its precondition, action and expected observation. US1, US4 and US7 are accepted paths. US2, US5 and US8 are refusals. US3, US6 and US9 check independent verdicts, recovery without notification and transport fragmentation.

**Inputs** — The fields of OwnerProof, JournalVersion and Frame. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/application/select-owner.ts` for the owner, `src/adapters/journal/index.ts` with `src/application/recover.ts` for the journal, and `src/adapters/windows/bridge.ts` with `src/entrypoints/local.ts` for the local channel.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
