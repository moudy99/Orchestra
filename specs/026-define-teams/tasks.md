# Tasks · Version, compile and manage team definitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check the predecessors listed in `specs/026-define-teams/plan.md`. Record available evidence and baseline behavior in `specs/026-define-teams/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/026-define-teams/contracts/behavior.md` in `tests/version-workflows.test.ts`, `tests/compile-graph.test.ts` and `tests/manage-library.test.ts` and exercise the existing public boundary first.

## US1 · Version an editable team definition

- [ ] T003 [US1] Add a failing example in `tests/version-workflows.test.ts` for FR-001 and FR-002. Assert that the new revision reflects one model override and layout alone preserves execution identity.
- [ ] T004 [US1] In `src/adapters/contracts/workflow.ts` implement FR-001 against `data-model.md` → `WorkflowRevision.executionDigest` as in plan step 1. Keep parseTeam as the v1 boundary.
- [ ] T005 [US1] In `src/domain/revision.ts` implement FR-002 and enforce `WorkflowRevision.executionDigest` as in plan step 2. Canonicalize unordered maps and separate presentation state.

## US2 · Refuse an invalid revision

- [ ] T006 [US2] In `tests/version-workflows.test.ts` reproduce FR-003: an imported revision has duplicate IDs, an unknown schema or a missing skill, and I try to publish. Assert that the prior version remains runnable and the invalid element is identified.
- [ ] T007 [US2] In `src/adapters/migrate-team.ts` complete FR-003 and FR-013 as in plan step 3. Reject unsafe path references and leave old revisions readable.
- [ ] T008 [US2] Exercise repeated and reopened observations for US1 and US2 in `tests/version-workflows.test.ts`. Compare subject, disposition and effects against SC-001, SC-002 and SC-010. Check redaction and isolation.

## US3 · Meaningful revision identity

- [ ] T009 [US3] In `tests/version-workflows.test.ts` add the SC-003 regression. Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.
- [ ] T010 [US3] Enforce FR-004 at the boundary of `src/adapters/migrate-team.ts` and its owning operation in `src/domain/revision.ts`.

## US4 · Compile safe decisions and loops

- [ ] T011 [US4] Add a failing example in `tests/compile-graph.test.ts` for FR-005 and FR-006. Assert that one deterministic route exists for every declared outcome and all successful paths include the required gates.
- [ ] T012 [US4] In `src/domain/graph.ts` implement FR-005 against `data-model.md` → `CompiledGraph.repeats` as in plan step 4. Prove required inputs dominate consumers or arrive through a complete join.
- [ ] T013 [US4] In `src/domain/graph-safety.ts` implement FR-006 and enforce `CompiledGraph.repeats` as in plan step 5. Require the graph without bounded back edges to be acyclic.

## US5 · Refuse an unsafe graph

- [ ] T014 [US5] In `tests/compile-graph.test.ts` reproduce FR-007: a return bypasses its counter, an input exists on only one branch or two writers overlap, and I validate the graph. Assert that publication fails and identifies each affected node, port or edge.
- [ ] T015 [US5] In `src/application/compile-workflow.ts` complete FR-007 and FR-013 as in plan step 6. Keep original diagnostic pointers and refuse executable expressions.
- [ ] T016 [US5] Exercise repeated and reopened observations for US4 and US5 in `tests/compile-graph.test.ts`. Compare subject, disposition and effects against SC-004, SC-005 and SC-010. Check redaction and isolation.

## US6 · Counter bypass

- [ ] T017 [US6] In `tests/compile-graph.test.ts` add the SC-006 regression. Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.
- [ ] T018 [US6] Enforce FR-008 at the boundary of `src/application/compile-workflow.ts` and its owning operation in `src/domain/graph-safety.ts`.

## US7 · Manage saved teams

- [ ] T019 [US7] Add a failing example in `tests/manage-library.test.ts` for FR-009 and FR-010. Assert that the picker lists one restored copy with the same identity and old runs show their original names.
- [ ] T020 [US7] In `src/domain/library.ts` implement FR-009 against `data-model.md` → `LibraryEntry.normalizedName` as in plan step 7. Protect the starter from in-place changes.
- [ ] T021 [US7] In `src/application/library.ts` implement FR-010 and enforce `LibraryEntry.normalizedName` as in plan step 8. Archive referenced items instead of deleting history.

## US8 · Protect a saved team

- [ ] T022 [US8] In `tests/manage-library.test.ts` reproduce FR-011: another editor publishes first or a trimmed name collides, and I save the stale draft. Assert that the current revision survives and I can compare changes or save a separate copy.
- [ ] T023 [US8] In `src/presentation/designer/Library.tsx` complete FR-011 and FR-013 as in plan step 9. Show affected drafts and runs.
- [ ] T024 [US8] Exercise repeated and reopened observations for US7 and US8 in `tests/manage-library.test.ts`. Compare subject, disposition and effects against SC-007, SC-008 and SC-010. Check redaction and isolation.

## US9 · Restore conflicts

- [ ] T025 [US9] In `tests/manage-library.test.ts` add the SC-009 regression. Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.
- [ ] T026 [US9] Enforce FR-012 at the boundary of `src/presentation/designer/Library.tsx` and its owning operation in `src/application/library.ts`.

## Verification and handoff

- [ ] T027 Run `specs/026-define-teams/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A19, A20, A22 in `specs/026-define-teams/progress.md`.
- [ ] T028 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T002 prepare all fixtures. Each group runs primary behavior, protection and integration, then its additional boundary: T003–T010 revisions, T011–T018 compilation, T019–T026 library. Compilation needs a revision and the library publishes only a compiled revision. T027–T028 require all nine stories. Keep tasks sequential within a group because they share fixtures and one acceptance boundary.
