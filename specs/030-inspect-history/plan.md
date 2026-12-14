# Implementation plan · Inspect and rerun run history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13a–W13b · A07, A14, A16, A17, A21, A22 · 2026-12-14. **Predecessors** — 011-scope-handoffs, 012-start-run, 016-control-run, 021-bind-models, 025-complete-runs, 026-define-teams, 029-follow-runs. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Reports are untrusted input even when they came from a configured provider. Treating the display path as authorization would expose unrelated files. A stable cursor prevents skipped or duplicated runs as new activity arrives. Display metadata belongs to the immutable run snapshot. An old approval authorizes only its original subject, so a fresh run must pass preflight again even when its team bytes are unchanged.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/read-report.ts` — Resolve by project, run and linked artifact ID. Verify reader access and content hash at every open. Follow authorized parent links only and cap recursive traversal.
2. `src/presentation/run/ReportView.tsx` — Render inert Markdown with raw HTML, remote images and executable link schemes disabled. Show producing role, input references and current verification status.
3. `tests/support/report-fixtures.ts` — Substitute a parent, tamper with the final report, revoke membership during a read and include hostile links. Verify no stale content remains visible and the journal stays unchanged.
4. `src/application/history.ts` — Project workflow revision, initiator, start, duration, status, current head, roles and reported usage. Keep unknown cost separate from zero. Scope all filters and pagination to authorized data.
5. `src/presentation/run/HistoryView.tsx` — Render read-only details and restore filters, list position and selection on Back. Distinguish empty results, inaccessible projects and missing artifacts.
6. `tests/support/history-fixtures.ts` — Rebuild a discarded index, interleave updates between pages, exercise timestamp ties and revoke access. Compare pinned display values after rename and archive.
7. `src/domain/restart.ts` — Derive actions from terminal state, pause reason, effect reconciliation and available snapshots. Resume preserves cursor. Retry adds an attempt. Rerun and latest always request a different run ID.
8. `src/application/restart.ts` — Compare selected revision and current capability inventory. Rebind permissions, provider and baseline explicitly. Reuse idempotent start for new runs and retain the predecessor link.
9. `src/presentation/run/RestartDialog.tsx` — Show a revision and grant comparison before confirming. Test archived templates, repeated clicks, lost responses and a superseded latest version.

## Integration checkpoint

Run the US3, US6 and US9 checks from the [spec](spec.md) against the same fixture. For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/inspect-history.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ReportView.availability, HistoryPage.nextCursor and RestartChoice.mode](data-model.md). Reproduce US2, US5 and US8 before wiring the final boundary and compare before and after evidence. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/report-fixtures.ts`, `tests/support/history-fixtures.ts` and `src/presentation/run/RestartDialog.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owners of ReportView, HistoryPage and RestartChoice defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A07, A14, A16, A17, A21, A22 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the spec’s boundaries section stand.
