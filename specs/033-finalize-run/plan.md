# Implementation plan · Produce a verified final report

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W09b · A10, A11, A16, A17 · 2026-12-13. **Predecessors** — 010-store-artifacts, 011-scope-handoffs, 032-exercise-team. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A verified index lets users inspect every claim. A model-authored success flag alone cannot establish a completed run.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/completion.ts` — Reconcile all criteria, review clearance, tester membership, issue dispositions and unsettled operations. Reject missing verification even when the summary claims success.
2. `src/application/finalize.ts` — Render final-report.md and a machine-readable index from verified facts. Link the immutable outputs and terminal event atomically under a stable finalization key.
3. `src/adapters/artifacts/final-report.ts` — Build safe references with unknown cost explicitly represented. Reopen corrupted and missing artifacts as unavailable after completion without rewriting history.

## Integration checkpoint

Remove a verified report after completion, reload and compare terminal event count, missing reference and absence of any automatic replacement.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/finalize-run.test.ts`.

## Failure and recovery

Protect the identity and constraints in [FinalIndex.artifacts](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that completion pauses without a false success and identifies the missing proof. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/artifacts/final-report.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of FinalIndex defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A10, A11, A16, A17 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No publishing, destructive cleanup or fabricated usage estimates.
