# Implementation plan · Join independent tester reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W05b · A10, A14 · 2026-12-13. **Predecessors** — 015-accept-results, 017-score-reviews. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Membership is stronger than counting results. A duplicate cannot stand in for a missing tester and a rename cannot reset progress.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/test-group.ts` — Snapshot required slots and read-only inputs at one head. Derive status from set equality and verified coverage. A completed test finding a bug is distinct from a blocked test.
2. `src/application/join-tests.ts` — Accept only the active attempt per slot. Save one report and conditionally reserve a single join key when the remaining set becomes empty in the transaction.
3. `tests/support/test-group.ts` — Drive one tester, three testers in every completion order and two last reports racing. Retry only a missing slot with a fresh attempt. Restart between acceptance and notification.

## Integration checkpoint

Finish two slots, replace the third attempt and deliver old then new completions. Compare preserved sibling hashes and exactly one validation intent.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/join-testers.test.ts`.

## Failure and recovery

Protect the identity and constraints in [TestGroup.requiredAssignments](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the join names UI as outstanding and neither existing success is discarded. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/test-group.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of TestGroup defined in the contract. Views and fixtures cannot become a second dispatcher.                  |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A10, A14 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.                 |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. Defect evaluation and live test environment setup are separate.
