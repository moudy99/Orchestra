# Tasks · Inspect linked evidence safely

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 011-scope-handoffs, 033-finalize-run, 045-inspect-workflow. Record available evidence and baseline behavior in `specs/046-inspect-artifacts/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/046-inspect-artifacts/contracts/behavior.md` in `tests/inspect-artifacts.test.ts` and exercise the existing public boundary first.

## US1 · Inspect linked evidence safely

- [ ] T003 [US1] Add a failing example in `tests/inspect-artifacts.test.ts` for FR-001 and FR-002. Assert that the correct evaluation shows its role, revision, input links and verified identity.
- [ ] T004 [US1] In `src/application/read-report.ts` implement FR-001 against `data-model.md` → `ReportView.availability`. Resolve by project, run and linked artifact ID. Verify reader access and content hash at every open. Follow authorized parent links only and cap recursive traversal.
- [ ] T005 [US1] In `src/presentation/run/ReportView.tsx` implement FR-002 and enforce `data-model.md` → `ReportView.availability`. Render inert Markdown with raw HTML, remote images and executable link schemes disabled. Show producing role, input references and current verification status.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/inspect-artifacts.test.ts` reproduce FR-003. Given a file is replaced, removed or contains an unsafe link, exercise the case where I open it after access changed. Assert that no external action runs and missing, changed or denied evidence is clearly distinguished.
- [ ] T007 [US2] In `tests/support/report-fixtures.ts` complete FR-003 and FR-004. Substitute a parent, tamper with the final report, revoke membership during a read and include hostile links. Verify no stale content remains visible and the journal stays unchanged.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/inspect-artifacts.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Loss of access

- [ ] T009 [US3] In `tests/inspect-artifacts.test.ts` add the SC-004 regression. Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `tests/support/report-fixtures.ts` and its owning operation in `src/presentation/run/ReportView.tsx`. A revoked reader must not continue seeing content from a previously authorized report when reloading or switching projects.

## Verification and handoff

- [ ] T011 Run `specs/046-inspect-artifacts/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A16, A17, A21 in `specs/046-inspect-artifacts/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
