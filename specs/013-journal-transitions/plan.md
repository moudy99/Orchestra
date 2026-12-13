# Implementation plan · Commit ordered state transitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04a · A07, A08, A14 · 2026-12-13. **Predecessors** — 012-start-run. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A transaction may contain several events. Treating event sequence and state version as the same number would misclassify valid answers.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/ports/journal.ts` — Declare read and compare-and-commit operations over plain records. Scope request receipts to project and actor. Keep effect execution outside the callback.
2. `src/application/run.ts` — Fold accepted events deterministically. Increment version once per commit and sequence once per event. Record the old cursor and next intents in the same compare-and-set.
3. `tests/support/run-store.ts` — Extend the shared fake with failure injection before each mutation. Replay committed events from sequence zero and compare cursor, counters, question and pending effects against stored state.

## Integration checkpoint

Read from version 4 while the transaction is open, then retry after rollback. Observe either sequence 9 or 11, never an intermediate sequence 10.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/journal-transitions.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Transition.expectedVersion](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no partial cursor, event, counter or reservation becomes visible. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/run-store.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Transition defined in the contract. Views and fixtures cannot become a second dispatcher.                 |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A07, A08, A14 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.            |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. No selected production persistence driver or automatic external effects.
