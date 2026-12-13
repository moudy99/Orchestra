# Tasks · Validate specialist reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites. Independent against the existing v1 baseline. Record available evidence and baseline behavior in `specs/008-decode-reports/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/008-decode-reports/contracts/behavior.md` in `tests/decode-reports.test.ts` and exercise the existing public boundary first.

## US1 · Validate specialist reports

- [ ] T003 [US1] Add a failing example in `tests/decode-reports.test.ts` for FR-001 and FR-002. Assert that one empty review is accepted and remains distinguishable from no report.
- [ ] T004 [US1] In `src/adapters/contracts/reports.ts` implement FR-001 against `data-model.md` → `Report.kind`. Use strict discriminated schemas. Parse criteria and unresolved items, tasks and dependencies, commit evidence, findings and rechecks, scored reasons, tester coverage, defect decisions or criterion outcomes according to kind.
- [ ] T005 [US1] In `src/domain/evidence.ts` implement FR-002 and enforce `data-model.md` → `Report.kind`. Represent the eight variants as plain values. Reject duplicate business IDs, nonfinite scores outside or inside the range, missing required collections and invalid dispositions. Keep empty findings legal.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/decode-reports.test.ts` introduce the FR-003 counterexample with two results share an issue ID or a score is text. Assert that the offending field is identified and zero results from that batch advance.
- [ ] T007 [US2] In `src/adapters/contracts/report-errors.ts` complete FR-003 and FR-004. Map rejected paths to stable safe diagnostics. Exercise one positive sample and malformed variant per kind, including an unknown version. Keep v1 replay events on their own decoder.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/decode-reports.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## Verification and handoff

- [ ] T009 Run `specs/008-decode-reports/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A05, A09, A10 in `specs/008-decode-reports/progress.md`.
- [ ] T010 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 require both stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
