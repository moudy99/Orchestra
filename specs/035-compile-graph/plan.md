# Implementation plan · Compile safe decisions and loops

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W10b · A18, A19 · 2026-12-13. **Predecessors** — 020-bound-corrections, 021-budget-work, 034-version-workflows. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A diagram can hide a bypass through a second return edge. Structural validation plus runtime budgets provides independent protection.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/graph.ts` — Index IDs, verify reachability and terminal reachability, check branch types and exhaustive disjoint conditions. Prove required inputs dominate consumers or arrive through a complete join.
2. `src/domain/graph-safety.ts` — Remove declared bounded back edges and require the remaining graph to be acyclic. Check repeat charges, split membership, matching joins, approval dominance and exclusive writers on every path.
3. `src/application/compile-workflow.ts` — Emit stable node and port maps with original diagnostic pointers. Compare starter execution against v1 for correction, clear, exhausted and cancelled outcomes. Refuse executable expressions.

## Integration checkpoint

Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/compile-graph.test.ts`.

## Failure and recovery

Protect the identity and constraints in [CompiledGraph.repeats](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that publication fails and identifies each affected node, port or edge. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/compile-workflow.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of CompiledGraph defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A18, A19 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No specialized host scheduler and no canvas coordinates in routing decisions.
