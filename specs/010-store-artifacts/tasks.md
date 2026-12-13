# Tasks · Save immutable handoff evidence

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 008-decode-reports. Record available evidence and baseline behavior in `specs/010-store-artifacts/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/010-store-artifacts/contracts/behavior.md` in `tests/store-artifacts.test.ts` and exercise the existing public boundary first.

## US1 · Save immutable handoff evidence

- [ ] T003 [US1] Add a failing example in `tests/store-artifacts.test.ts` for FR-001 and FR-002. Assert that each visit opens its own verified bytes and prior links still work.
- [ ] T004 [US1] In `src/adapters/artifacts/markdown.ts` implement FR-001 against `data-model.md` → `Artifact.digest`. Render approved structured fields as inert Markdown. Map kind to a fixed filename, keep each visit separate and hash structured and rendered bytes independently.
- [ ] T005 [US1] In `src/adapters/artifacts/store.ts` implement FR-002 and enforce `data-model.md` → `Artifact.digest`. Use an owned root outside Git, server-generated IDs and exclusive staging. Flush and close, verify bytes, publish without overwriting and return a manifest candidate.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/store-artifacts.test.ts` reproduce FR-003. Given the store stops after publishing bytes but before linking them, exercise the case where the run recovers. Assert that unlinked bytes cannot count as complete and matching evidence can be linked once.
- [ ] T007 [US2] In `src/application/save-artifact.ts` complete FR-003 and FR-004. Persist an intent before staging. Link both digests only after verification and reconcile interrupted stages by intent identity. Reject an existing mismatched destination. Inject disk failure at each step.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/store-artifacts.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Orphan recovery

- [ ] T009 [US3] In `tests/store-artifacts.test.ts` add the SC-004 regression. Inject interruption after staging, after finalization and after linking. Compare structured and Markdown digests. Hold a conflicting prior file byte-for-byte.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/application/save-artifact.ts` and its owning operation in `src/adapters/artifacts/store.ts`. A matching orphan can be recovered only for the same reserved artifact. Different bytes at that location must be preserved for inspection.

## Verification and handoff

- [ ] T011 Run `specs/010-store-artifacts/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A06, A16 in `specs/010-store-artifacts/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
