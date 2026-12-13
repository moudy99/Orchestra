# Tasks · Compile safe decisions and loops

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 020-bound-corrections, 021-budget-work, 034-version-workflows. Record available evidence and baseline behavior in `specs/035-compile-graph/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/035-compile-graph/contracts/behavior.md` in `tests/compile-graph.test.ts` and exercise the existing public boundary first.

## US1 · Compile safe decisions and loops

- [ ] T003 [US1] Add a failing example in `tests/compile-graph.test.ts` for FR-001 and FR-002. Assert that one deterministic route exists for every declared outcome and all successful paths include the required gates.
- [ ] T004 [US1] In `src/domain/graph.ts` implement FR-001 against `data-model.md` → `CompiledGraph.repeats`. Index IDs, verify reachability and terminal reachability, check branch types and exhaustive disjoint conditions. Prove required inputs dominate consumers or arrive through a complete join.
- [ ] T005 [US1] In `src/domain/graph-safety.ts` implement FR-002 and enforce `data-model.md` → `CompiledGraph.repeats`. Remove declared bounded back edges and require the remaining graph to be acyclic. Check repeat charges, split membership, matching joins, approval dominance and exclusive writers on every path.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/compile-graph.test.ts` reproduce FR-003. Given a return bypasses its counter, an input exists on only one branch or two writers overlap, exercise the case where I validate the graph. Assert that publication fails and identifies each affected node, port or edge.
- [ ] T007 [US2] In `src/application/compile-workflow.ts` complete FR-003 and FR-004. Emit stable node and port maps with original diagnostic pointers. Compare starter execution against v1 for correction, clear, exhausted and cancelled outcomes. Refuse executable expressions.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/compile-graph.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Counter bypass

- [ ] T009 [US3] In `tests/compile-graph.test.ts` add the SC-004 regression. Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/compile-workflow.ts` and its owning operation in `src/domain/graph-safety.ts`. A loop with two ways back must be rejected when only one return consumes an allowance.

## Verification and handoff

- [ ] T011 Run `specs/035-compile-graph/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A19 in `specs/035-compile-graph/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
