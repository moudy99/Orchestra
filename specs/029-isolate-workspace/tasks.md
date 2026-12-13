# Tasks · Prepare an isolated writable workspace

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 016-control-run, 025-persist-run-state, 028-write-plans. Record available evidence and baseline behavior in `specs/029-isolate-workspace/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/029-isolate-workspace/contracts/behavior.md` in `tests/isolate-workspace.test.ts` and exercise the existing public boundary first.

## US1 · Prepare an isolated writable workspace

- [ ] T003 [US1] Add a failing example in `tests/isolate-workspace.test.ts` for FR-001 and FR-002. Assert that one owned workspace opens at H0 and the original file remains byte-identical.
- [ ] T004 [US1] In `src/adapters/git/inspect.ts` implement FR-001 against `data-model.md` → `Workspace.leaseToken`. Resolve top level, common directory, worktree registry, porcelain status and full HEAD by argument vectors with explicit cwd. Reject redirected or ambiguous roots.
- [ ] T005 [US1] In `src/application/prepare-workspace.ts` implement FR-002 and enforce `data-model.md` → `Workspace.leaseToken`. Choose exactly one approved host or local worktree manager. Persist intent and acquire the scoped lease before creation. Verify ownership, branch identity and actual parent before handing over.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/isolate-workspace.test.ts` reproduce FR-003. Given a second run requests the same writable location or the parent moves, exercise the case where the writer attempts to claim access. Assert that the competing write is refused and existing work is preserved.
- [ ] T007 [US2] In `src/adapters/git/workspace.ts` complete FR-003 and FR-004. Inspect the registry on lost acknowledgement. Adopt a uniquely matching owned workspace or stop. Recheck before releasing and never delete a dirty or unowned directory.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/isolate-workspace.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Workspace identity

- [ ] T009 [US3] In `tests/isolate-workspace.test.ts` add the SC-004 regression. Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/adapters/git/workspace.ts` and its owning operation in `src/application/prepare-workspace.ts`. Two paths leading to the same writable workspace must not grant two independent write leases.

## Verification and handoff

- [ ] T011 Run `specs/029-isolate-workspace/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A14, A15 in `specs/029-isolate-workspace/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
