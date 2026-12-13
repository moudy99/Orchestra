# Implementation plan · Pause, resume and cancel safely

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04c · A08, A14 · 2026-12-13. **Predecessors** — 015-accept-results. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A durable stop barrier survives a process crash. Disabling a UI button alone cannot stop a pending worker.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/control.ts` — Define allowed transitions and idempotent responses for repeated controls. Require owner authority and expected version. Cancellation dominates pause and prevents later resume.
2. `src/application/control.ts` — Commit the barrier before requesting external stops. Collect acknowledgements by key. Revalidate lease, grants, budget, pending questions and head before resuming the verified cursor.
3. `src/application/recover.ts` — Reconstruct unsettled operations after restart. Preserve late evidence without advancing cancelled runs. Keep an uncertain writer visible until its effect is accounted for.

## Integration checkpoint

Race pause, resume and cancel with the same version. Reopen while stopping and prove no post-barrier dispatch and no premature lease transfer.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/control-run.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Barrier.mode](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no new work is scheduled and cancellation completes only after effects are reconciled. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/recover.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Barrier defined in the contract. Views and fixtures cannot become a second dispatcher.                    |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A08, A14 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.                 |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. No removal of user files, termination of unrelated sessions or forced lease transfer.
