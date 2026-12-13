# Upgrade contract · 054-upgrade-windows

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W14b. It does not assert a public T3 API. The authoritative rule for `Upgrade.stage` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | an installed user has saved evidence and the host still supports registration | Orchestra upgrades after a verified backup | one contribution remains and every retained report opens with its original digest |
| US2 | T3 changes incompatibly or migration stops halfway | the profile is reopened | new work is suspended and recoverable data and ordinary chat are preserved |

**US3 · Forward repair** — A recovery path must preserve newer evidence when a database rollback would erase work committed after activation. Write one valid post-upgrade record, fail verification and compare the retained data with the old snapshot. Require forward repair before new work.

**Inputs** — oldVersion, newVersion, hostPair, schemaVersion, backupRef, stage, activePayload. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `installer/windows/upgrade.ts` owns the central operation. `installer/windows/repair.ts` completes the boundary. Compare actual registration and manifest, recover from each interruption and reopen incompatible data read-only. Verify no T3 downgrade or channel change and preserve a forward-repair path.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
