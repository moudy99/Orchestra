# Tasks · Search and reopen run history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md) · [Verification](quickstart.md)

## Setup and prerequisites

- [ ] T001 Check prerequisites including 033-finalize-run, 036-manage-library, 046-inspect-artifacts. Record available evidence and baseline behavior in `specs/047-browse-history/progress.md`. Check the constitution and current branch before editing.
- [ ] T002 Define the independent fixtures from `specs/047-browse-history/contracts/behavior.md` in `tests/browse-history.test.ts` and exercise the existing public boundary first.

## US1 · Search and reopen run history

- [ ] T003 [US1] Add a failing example in `tests/browse-history.test.ts` for FR-001 and FR-002. Assert that both runs remain reachable once with pinned names and the prior filters restored.
- [ ] T004 [US1] In `src/application/history.ts` implement FR-001 against `data-model.md` → `HistoryPage.nextCursor`. Project workflow revision, initiator, start, duration, status, current head, roles and reported usage. Keep unknown cost separate from zero. Scope all filters and pagination to authorized data.
- [ ] T005 [US1] In `src/presentation/run/HistoryView.tsx` implement FR-002 and enforce `data-model.md` → `HistoryPage.nextCursor`. Render read-only details and restore filters, list position and selection on Back. Distinguish empty results, inaccessible projects and missing artifacts.

## US2 · Protect the previous state

- [ ] T006 [US2] In `tests/browse-history.test.ts` reproduce FR-003. Given the project is detached or access is revoked during pagination, exercise the case where I open an old bookmark. Assert that the unavailable state is visible and no other project’s results are shown.
- [ ] T007 [US2] In `tests/support/history-fixtures.ts` complete FR-003 and FR-004. Rebuild a discarded index, interleave updates between pages, exercise timestamp ties and revoke access. Compare pinned display values after rename and archive.
- [ ] T008 [US2] Exercise repeated and reopened observations for both stories in `tests/browse-history.test.ts`. Compare subject, disposition and effects against SC-001 through SC-003. Check redaction and isolation.

## US3 · Pagination consistency

- [ ] T009 [US3] In `tests/browse-history.test.ts` add the SC-004 regression. Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.
- [ ] T010 [US3] Enforce FR-005 at the boundary of `tests/support/history-fixtures.ts` and its owning operation in `src/presentation/run/HistoryView.tsx`. Repeated navigation during a simultaneous run update must not expose duplicate or missing historical entries within one listing.

## Verification and handoff

- [ ] T011 Run `specs/047-browse-history/quickstart.md`, update `tests/architecture.test.ts` if a new boundary needs coverage and verify the v1 simulation. Record actual results against A21, A22 in `specs/047-browse-history/progress.md`.
- [ ] T012 Update `docs/HANDOFF.md` and `specs/README.md`. Review the diff, exclusions and rollback. Submit only this spec and its implementation for review when authorized.

**Order** — T001–T005 establish the primary behavior. T006–T008 exercise protection and integration. T009–T010 cover the additional boundary. T011–T012 require all three stories. Keep these tasks sequential because they share fixtures and a single acceptance boundary.
