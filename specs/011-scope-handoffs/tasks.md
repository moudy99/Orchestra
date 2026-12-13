# Tasks · Restrict each agent's handoff

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [x] T001 Check prerequisites including 009-correlate-results, 010-store-artifacts. Record available evidence and baseline behavior in `specs/011-scope-handoffs/progress.md`. Check the constitution and current branch before editing.
- [x] T002 Define the independent fixtures from `specs/011-scope-handoffs/contracts/behavior.md` in `tests/scope-handoffs.test.ts` and exercise the existing public boundary first.

## US1 · Restrict each agent's handoff

- [x] T003 [US1] Add a failing example in `tests/scope-handoffs.test.ts` for FR-001 and FR-002. Assert that only R1 is required work and the shared scope digest matches the approved draft.
- [x] T004 [US1] In `src/domain/handoff.ts` implement FR-001 against `data-model.md` → `Handoff.artifactIds`. Intersect explicit input mappings with project grants, role needs and destination policy. Distinguish advisory context from actionable IDs. Reject unknown or missing required parents.
- [x] T005 [US1] In `src/adapters/artifacts/read.ts` implement FR-002 and enforce `data-model.md` → `Handoff.artifactIds`. Resolve IDs under the owned root, reject redirected components and verify final bytes against the manifest before returning content. Exercise directory junctions, missing files and substitution.

## US2 · Protect the previous state

- [x] T006 [US2] In `tests/scope-handoffs.test.ts` reproduce FR-003. Given a permitted filename points outside the run or the parent digest changed, exercise the case where the specialist requests it. Assert that zero external bytes are returned and the run identifies the broken reference.
- [x] T007 [US2] In `src/application/read-handoff.ts` complete FR-003 and FR-004. Recheck grants at read time. Return all verified inputs together or a typed denial. Treat report instructions as quoted evidence. Record only IDs and safe refusal reasons.
- [x] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/scope-handoffs.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Revoked access

- [x] T009 [US3] In `tests/scope-handoffs.test.ts` add the SC-004 regression. Prepare a valid manifest, revoke its destination before opening it and count zero returned bytes. Test a directory junction as a separate denial.
- [x] T010 [US3] Enforce FR-005 at the boundary of `src/application/read-handoff.ts` and its owning operation in `src/adapters/artifacts/read.ts`. Changing an allowed destination must trigger a new permission decision even when the input reports have not changed.

## Verification and handoff

- [x] T011 Run `specs/011-scope-handoffs/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A06, A16, A17 in `specs/011-scope-handoffs/progress.md`.
- [x] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
