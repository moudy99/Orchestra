# Implementation plan · Budget work and bind roles to models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W05c, W06a, W06b · A03, A12, A13, A14, A17 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 011-scope-handoffs, 012-start-run, 014-claim-assignments, 016-control-run, 020-bound-corrections. Verify their behavior on current main before implementation. Rebase onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why time is counted as a union, why tool isolation needs host evidence and why a fallback needs an approved binding.

Build in order: the budget (US1–US3), then role bindings (US4–US6), then fallback (US7–US9). Fallback depends on both, because an alternate needs remaining allowance and an approved binding.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Budget and fallback work use deterministic fixtures with no host mutation, network access or paid model. Role binding uses a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. Budget: `src/domain/budget.ts`, `src/application/admit-work.ts`, then `src/application/recover.ts`.
2. Roles: `src/adapters/t3/models.ts`, `src/domain/binding.ts`, then `src/application/preflight.ts`.
3. Fallback: `src/adapters/t3/failures.ts`, the candidate scan in `src/domain/binding.ts`, then `src/application/dispatch.ts`.

[Tasks](tasks.md) carry the detailed rules for each step.

## Integration checkpoints

Pass the US3 check before role bindings and the US6 check before fallback. For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` for the budget and `git show docs/orchestra-product-plan:docs/implementation/host.md` for bindings and fallback. Keep the public acceptance boundary in `tests/bind-models.test.ts`.

## Failure and recovery

Protect the constraints in [Budget.visitCount, Binding.skillDigests and Fallback.reason](data-model.md). Reproduce US2, US5 and US8 before wiring the final boundaries. Compare before and after evidence against the refusals in the [contract](contracts/behavior.md). Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/recover.ts`, `src/application/preflight.ts` and `src/application/dispatch.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Fixtures first. Live evidence only on a supported, authorized and cleaned-up profile. |
| II · Single authority | Use the owners of Budget, Binding and Fallback defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A12, A13, A14, A17 within this feature’s boundary using US1–US9. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No billing estimates, platform timeout changes or forced termination of an unverified writer. No credential storage or live provider invocation. No silent provider substitution, expanded access or retry after an unknown charge.
