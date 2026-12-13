# Implementation plan · Route reviewed findings

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W05a · A06, A09 · 2026-12-13. **Predecessors** — 008-decode-reports, 013-journal-transitions. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Exact ID comparison prevents one duplicate score from concealing a missing finding. Full Team uses numeric scores independently of contributor CI labels.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/scores.ts` — Require a score and nonblank rationale with an evidence reference per ID. Test 0, 5, 5.1, 10, negative, over 10 and nonnumeric values.
2. `src/domain/decisions.ts` — Extract exact coverage without breaking the existing simulator. Delete each received ID from the expected set once. Filter in original order with strict greater-than-five. Only an explicitly empty review permits an empty score set.
3. `src/application/record-scores.ts` — Persist dispositions and parent report digest together. Propose one correction batch or a clear outcome to the transition owner. Pause incomplete coverage and preserve the original review.

## Integration checkpoint

Compare scores 0, 5, 5.1, 10, -1 and 11. Require one reason per ID. Verify an explicit empty review separately from an absent review.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/score-reviews.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Evaluation.scores](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no correction or tester group opens and the missing evidence is identified. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/record-scores.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Evaluation defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A06, A09 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Charging budgets and starting testers belong to later work.
