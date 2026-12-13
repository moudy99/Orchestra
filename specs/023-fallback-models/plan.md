# Implementation plan · Switch models on proven capacity loss

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W06b · A03, A13, A17 · 2026-12-13. **Predecessors** — 014-claim-assignments, 021-budget-work, 022-bind-roles. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A model switch can change the data recipient. Explicitly approved bindings and effect reconciliation protect both privacy and idempotency.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/t3/failures.ts` — Translate trusted provider signals into typed capacity, permission, cancellation, incompatible input, uncertain delivery or unknown failure. Do not infer capacity from free-form report text.
2. `src/domain/binding.ts` — Scan the pinned ordered candidates once, skipping previously used instance and model pairs. Require compatible capabilities, permitted destination and remaining budget. Preserve the logical effect key.
3. `src/application/dispatch.ts` — Open a distinct thread and attempt on change. Link prior reason and actual identity. Retain earlier completed siblings and reject late results from the old attempt. Stop on exhaustion.

## Integration checkpoint

Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/fallback-models.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Fallback.reason](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no alternate receives data and the run shows the precise recovery action. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/dispatch.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Fallback defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A13, A17 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No silent provider substitution, expanded access or retry after an unknown charge.
