# Tasks · Adjudicate tester defects

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites. 018-join-testers. Record available evidence and baseline behavior in `specs/019-validate-defects/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/019-validate-defects/contracts/behavior.md` in `tests/validate-defects.test.ts` and exercise the existing public boundary first.

## US1 · Adjudicate tester defects

- [ ] T003 [US1] Add a failing example in `tests/validate-defects.test.ts` for FR-001 and FR-002. Assert that one required defect references both reproductions and the rejection retains its rationale.
- [ ] T004 [US1] In `src/domain/issues.ts` implement FR-001 against `data-model.md` → `Defect.decision`. Index every occurrence by source report and local ID. Link aliases only with compatible criterion, failing behavior and reproduction. Keep conflicting matches open.
- [ ] T005 [US1] In `src/domain/defect-decisions.ts` implement FR-002 and enforce `data-model.md` → `Defect.decision`. Require one disposition per canonical issue and exact coverage of source observations. Route every valid defect regardless of severity. An unresolved item takes precedence over clearing.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/validate-defects.test.ts` introduce the FR-003 counterexample with two possible matches disagree or a defect has no decision. Assert that the ambiguous items stay unresolved and completion is blocked.
- [ ] T007 [US2] In `src/application/record-defects.ts` complete FR-003 and FR-004. Save aliases and dispositions against the joined group atomically. Preserve distinct charged correction IDs when identities merge and carry required reproductions into rechecks.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/validate-defects.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## Verification and handoff

- [ ] T009 Run `specs/019-validate-defects/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A11, A12 in `specs/019-validate-defects/progress.md`.
- [ ] T010 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 require both stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
