# OwnerProof contract · 024-select-run-owner

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W04b. It does not assert a public T3 API. The authoritative rule for `OwnerProof.verdict` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a candidate preserves receipts, events and pending work across restart | a committed answer and an interrupted effect are recovered | the answer schedules a single plan and the effect has one accountable owner |
| US2 | the host cannot prove transactions, cross-run locking or user identity | startup evaluates live execution | the unsupported route stays disabled and a missing capability is named |

**US3 · Independent verdicts** — Execution support must be recorded independently of the native composer verdict. A partial demonstration cannot establish live readiness. Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.

**Inputs** — hostBuild, serverBuild, owner, ownerVersion, capabilities, scenarios, verdict. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `src/application/select-owner.ts` owns the central operation. `docs/ARCHITECTURE.md` completes the boundary. Record a decision table with redacted evidence and recovery tradeoffs. Run cases against disposable candidates when authorized. If neither qualifies keep simulation available and disable writable execution.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
