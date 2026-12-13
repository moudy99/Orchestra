# Implementation plan · Version an editable team definition

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W10a · A18, A22 · 2026-12-13. **Predecessors** — 008-decode-reports. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A distinct editable format avoids weakening the fixed v1 contract. Immutable revisions preserve the evidence behind older runs.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/workflow.ts` — Keep parseTeam as the v1 boundary. Introduce an explicit editable v2 document with stable role and assignment IDs, role prompt references, ordered skills, output types, permission ceilings and model overrides.
2. `src/domain/revision.ts` — Resolve references before freezing. Preserve candidate order and guard meaningful defaults against accidental inheritance. Canonicalize unordered maps and separate presentation state.
3. `src/adapters/migrate-team.ts` — Convert a copy of the bundled template to v2. Compare role inputs, bounds, routes and assignment outputs to v1. Reject unsafe path references and leave old revisions readable.

## Integration checkpoint

Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/version-workflows.test.ts`.

## Failure and recovery

Protect the identity and constraints in [WorkflowRevision.executionDigest](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the prior version remains runnable and the invalid element is identified. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/migrate-team.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of WorkflowRevision defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A18, A22 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No arbitrary scripts, graphical editor or changing active run bindings.
