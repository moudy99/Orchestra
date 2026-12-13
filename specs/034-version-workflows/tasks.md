# Tasks · Version an editable team definition

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 008-decode-reports. Record available evidence and baseline behavior in `specs/034-version-workflows/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/034-version-workflows/contracts/behavior.md` in `tests/version-workflows.test.ts` and exercise the existing public boundary first.

## US1 · Version an editable team definition

- [ ] T003 [US1] Add a failing example in `tests/version-workflows.test.ts` for FR-001 and FR-002. Assert that the new revision reflects one model override and layout alone preserves execution identity.
- [ ] T004 [US1] In `src/adapters/contracts/workflow.ts` implement FR-001 against `data-model.md` → `WorkflowRevision.executionDigest`. Keep parseTeam as the v1 boundary. Introduce an explicit editable v2 document with stable role and assignment IDs, role prompt references, ordered skills, output types, permission ceilings and model overrides.
- [ ] T005 [US1] In `src/domain/revision.ts` implement FR-002 and enforce `data-model.md` → `WorkflowRevision.executionDigest`. Resolve references before freezing. Preserve candidate order and guard meaningful defaults against accidental inheritance. Canonicalize unordered maps and separate presentation state.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/version-workflows.test.ts` reproduce FR-003. Given an imported revision has duplicate IDs, an unknown schema or a missing skill, exercise the case where I try to publish. Assert that the prior version remains runnable and the invalid element is identified.
- [ ] T007 [US2] In `src/adapters/migrate-team.ts` complete FR-003 and FR-004. Convert a copy of the bundled template to v2. Compare role inputs, bounds, routes and assignment outputs to v1. Reject unsafe path references and leave old revisions readable.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/version-workflows.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Meaningful revision identity

- [ ] T009 [US3] In `tests/version-workflows.test.ts` add the SC-004 regression. Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/adapters/migrate-team.ts` and its owning operation in `src/domain/revision.ts`. A layout-only change must preserve behavior. Changing a prompt, ordered skill or return condition must produce a distinct execution identity.

## Verification and handoff

- [ ] T011 Run `specs/034-version-workflows/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A18, A22 in `specs/034-version-workflows/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
