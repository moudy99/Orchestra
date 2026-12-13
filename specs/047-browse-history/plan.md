# Implementation plan · Search and reopen run history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13b · A21, A22 · 2026-12-13. **Predecessors** — 033-finalize-run, 036-manage-library, 046-inspect-artifacts. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A stable cursor prevents skipped or duplicated runs as new activity arrives. Display metadata belongs to the immutable run snapshot.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/history.ts` — Project workflow revision, initiator, start, duration, status, current head, roles and reported usage. Keep unknown cost separate from zero. Scope all filters and pagination to authorized data.
2. `src/presentation/run/HistoryView.tsx` — Render read-only details and restore filters, list position and selection on Back. Distinguish empty results, inaccessible projects and missing artifacts.
3. `tests/support/history-fixtures.ts` — Rebuild a discarded index, interleave updates between pages, exercise timestamp ties and revoke access. Compare pinned display values after rename and archive.

## Integration checkpoint

Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/browse-history.test.ts`.

## Failure and recovery

Protect the identity and constraints in [HistoryPage.nextCursor](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the unavailable state is visible and no other project’s results are shown. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/history-fixtures.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of HistoryPage defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A21, A22 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No new run, mutation of an old result or global cross-project search.
