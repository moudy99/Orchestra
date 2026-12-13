# Implementation plan · Account for visits and active time

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W05c · A12, A14 · 2026-12-13. **Predecessors** — 014-claim-assignments, 016-control-run, 020-bound-corrections. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Elapsed wall time across a user question would consume compute the user never used. Summing parallel tests would triple a shared interval.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/budget.ts` — Use trusted elapsed intervals in milliseconds. Sum their union for run time, exclude explicit human waits, preserve elapsed step time across fallbacks and reject invalid clock movement.
2. `src/application/admit-work.ts` — Check the frozen limits before each opening and dispatch. Pause at the 30-minute step or 240-minute active-run boundary for the starter. Track invocation count separately from visit count.
3. `src/application/recover.ts` — Rebuild intervals from recorded opens and closes. Reconcile unknown in-flight time rather than granting extra credit. Test just before, exactly at and just after each limit with a fake clock.

## Integration checkpoint

Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/budget-work.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Budget.visitCount](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no further work starts and the exhausted allowance is displayed. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/recover.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Budget defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A12, A14 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No billing estimates, platform timeout changes or forced termination of an unverified writer.
