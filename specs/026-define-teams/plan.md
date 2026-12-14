# Implementation plan · Version, compile and manage team definitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W10a–W11a · A18, A19, A20, A22 · 2026-12-14. **Predecessors** — 008-decode-reports, 020-bound-corrections, 021-bind-models. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why revisions, compilation and the library each need their own boundary.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. For the library, bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls, and use Playwright for the authorized UI journey.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

Revisions (US1–US3) come first, compilation (US4–US6) validates a revision and the library (US7–US9) publishes only a compiled revision.

1. `src/adapters/contracts/workflow.ts` — Keep parseTeam as the v1 boundary. Introduce an explicit editable v2 document with stable role and assignment IDs, role prompt references, ordered skills, output types, permission ceilings and model overrides.
2. `src/domain/revision.ts` — Resolve references before freezing. Preserve candidate order and guard meaningful defaults against accidental inheritance. Canonicalize unordered maps and separate presentation state.
3. `src/adapters/migrate-team.ts` — Convert a copy of the bundled template to v2. Compare role inputs, bounds, routes and assignment outputs to v1. Reject unsafe path references and leave old revisions readable.
4. `src/domain/graph.ts` — Index IDs, verify reachability and terminal reachability, check branch types and exhaustive disjoint conditions. Prove required inputs dominate consumers or arrive through a complete join.
5. `src/domain/graph-safety.ts` — Remove declared bounded back edges and require the remaining graph to be acyclic. Check repeat charges, split membership, matching joins, approval dominance and exclusive writers on every path.
6. `src/application/compile-workflow.ts` — Emit stable node and port maps with original diagnostic pointers. Compare starter execution against v1 for correction, clear, exhausted and cancelled outcomes. Refuse executable expressions.
7. `src/domain/library.ts` — Define lifecycle rules and name conflicts, including restore collisions. Protect the starter from in-place changes. A duplicate receives a new workflow identity and preserved role references.
8. `src/application/library.ts` — Use expected parent when publishing, compile the revision and atomically update the project index. Return conflict details without overwriting either draft. Archive referenced items instead of deleting history.
9. `src/presentation/designer/Library.tsx` — Provide search, active and archived lists, compare and copy actions. Show affected drafts and runs. Test two windows, long names, refresh and Back with a fake client.

## Integration checkpoint

Run the US3, US6 and US9 regressions from the [contract](contracts/behavior.md) against one copied starter.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` (revisions and compilation) and `git show docs/orchestra-product-plan:docs/implementation/host.md` (library) from this checkout. Keep the public acceptance boundaries in `tests/version-workflows.test.ts`, `tests/compile-graph.test.ts` and `tests/manage-library.test.ts`.

## Failure and recovery

Protect the identity and constraints in [WorkflowRevision.executionDigest, CompiledGraph.repeats and LibraryEntry.normalizedName](data-model.md). Reproduce US2, US5 and US8 before wiring each final boundary. Compare before and after evidence for each refusal. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/migrate-team.ts`, `src/application/compile-workflow.ts` and `src/presentation/designer/Library.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owners of WorkflowRevision, CompiledGraph and LibraryEntry defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A18, A19, A20, A22 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused tests, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
