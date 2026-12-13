# Tasks · Rerun a historical workflow

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 012-start-run, 016-control-run, 023-fallback-models, 047-browse-history. Record available evidence and baseline behavior in `specs/048-rerun-snapshot/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/048-rerun-snapshot/contracts/behavior.md` in `tests/rerun-snapshot.test.ts` and exercise the existing public boundary first.

## US1 · Rerun a historical workflow

- [ ] T003 [US1] Add a failing example in `tests/rerun-snapshot.test.ts` for FR-001 and FR-002. Assert that one linked run uses revision 2 with fresh consent and the original remains immutable.
- [ ] T004 [US1] In `src/domain/restart.ts` implement FR-001 against `data-model.md` → `RestartChoice.mode`. Derive actions from terminal state, pause reason, effect reconciliation and available snapshots. Resume preserves cursor. Retry adds an attempt. Rerun and latest always request a different run ID.
- [ ] T005 [US1] In `src/application/restart.ts` implement FR-002 and enforce `data-model.md` → `RestartChoice.mode`. Compare selected revision and current capability inventory. Rebind permissions, provider and baseline explicitly. Reuse idempotent start for new runs and retain the predecessor link.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/rerun-snapshot.test.ts` reproduce FR-003. Given a historical permission was revoked or a write remains uncertain, exercise the case where I choose retry or rerun. Assert that the affected option is blocked with a reason and no grant is reused.
- [ ] T007 [US2] In `src/presentation/run/RestartDialog.tsx` complete FR-003 and FR-004. Show a revision and grant comparison before confirming. Test archived templates, repeated clicks, lost responses and a superseded latest version.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/rerun-snapshot.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · A deliberate new start

- [ ] T009 [US3] In `tests/rerun-snapshot.test.ts` add the SC-004 regression. Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `src/presentation/run/RestartDialog.tsx` and its owning operation in `src/application/restart.ts`. Starting the latest team must show the differences from the selected snapshot before requiring fresh authorization.

## Verification and handoff

- [ ] T011 Run `specs/048-rerun-snapshot/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A07, A14, A22 in `specs/048-rerun-snapshot/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
