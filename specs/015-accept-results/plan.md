# Implementation plan · Settle verified work once

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A05, A08, A10 · 2026-12-13. **Predecessors** — 011-scope-handoffs, 014-claim-assignments. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A second comparison closes the gap while files are being written. Early validation alone misses a changed run.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/receive.ts` — Classify the delivery against the trusted mapping, validate the report contract, resolve input parents and stage verified artifacts without holding a transaction open.
2. `src/domain/settlement.ts` — Evaluate eligibility again against current head, attempt, barrier and required evidence. Return a legal outcome or quarantine reason. Never accept a model-supplied next cursor.
3. `src/application/run.ts` — Settle the attempt, save the delivery receipt, link evidence and append the decision and permitted next intents atomically. Race a cancellation and a duplicate reply against commit.

## Integration checkpoint

Interrupt immediately after the transition commits. Replay with the same evidence and count one receipt, one artifact link and one next intent.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/accept-results.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Settlement.sourceEventId](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no next work opens and staged evidence is recoverable. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/run.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Settlement defined in the contract. Views and fixtures cannot become a second dispatcher.                 |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A05, A08, A10 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.            |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. No UI projections or provider-specific wire handling.
