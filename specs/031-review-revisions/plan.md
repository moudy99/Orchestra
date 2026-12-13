# Implementation plan · Review and repair a changed revision

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W09a · A09, A12, A13 · 2026-12-13. **Predecessors** — 017-score-reviews, 020-bound-corrections, 021-budget-work, 023-fallback-models, 030-verify-commit. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A new commit can regress earlier fixes. A review of only the most recent patch cannot establish cumulative clearance.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/review-round.ts` — Check cumulative diff baseline and latest parent. Preserve occurrence IDs, explicit empty review and reproduction outcomes. Reject a silent disappearance or foreign-head recheck.
2. `src/application/review-revision.ts` — Give Reviewer read-only context. Hand every finding to Staff. Route accepted batches through the correction ledger, new plan, implementation and fresh review. Allow only verified clear heads into testing.
3. `tests/support/review-route.ts` — Simulate a renamed unresolved finding, an exhausted limit and a quota fallback. Compare correction count, required IDs, model attribution and next cursor before and after replay.

## Integration checkpoint

Reintroduce R1 on the next revision with a new title and the original reproduction. Verify the canonical identity and that no tests run before renewed review.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/review-revisions.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ReviewRound.rechecks](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no test group starts and the missing recheck is named. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/review-route.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of ReviewRound defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A09, A12, A13 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No GitHub actions, automatic merges or bypass of the review gate.
