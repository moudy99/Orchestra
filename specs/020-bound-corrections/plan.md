# Implementation plan · Bound correction rounds

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W05c · A09, A11, A12 · 2026-12-13. **Predecessors** — 016-control-run, 017-score-reviews, 019-validate-defects. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A shared counter prevents endless switching between QA and review. Separate canonical counters protect against repeated fixes under renamed titles.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/progress.ts` — Compare proposed charges against the pinned starter limits of 3 review, 3 QA, 5 combined and 2 per issue. Check every limit before applying any increment.
2. `src/application/request-correction.ts` — Atomically record the batch, charge one total and one source round, increment each affected issue once and queue one Planner intent. Hold on unresolved or unverified progress.
3. `tests/support/correction-history.ts` — Replay review 3/4, QA 3/4, total 5/6 and per-issue 2/3. Vary aliases, mixed batches, repeated callbacks and restart. Confirm no partial charges on refusal.

## Integration checkpoint

Use three prior review rounds and two QA rounds. Reject another QA round even when its category has room. Compare every counter before and after.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/bound-corrections.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Correction.canonicalIds](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the run pauses with its history and no new round or planning action is written. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/correction-history.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Correction defined in the contract. Views and fixtures cannot become a second dispatcher.                 |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A09, A11, A12 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.            |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. Elapsed-time and step accounting use a separate decision. Product budgets do not apply to GitHub review jobs.
