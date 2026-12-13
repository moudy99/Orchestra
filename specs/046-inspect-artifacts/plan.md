# Implementation plan · Inspect linked evidence safely

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13a · A16, A17, A21 · 2026-12-13. **Predecessors** — 011-scope-handoffs, 033-finalize-run, 045-inspect-workflow. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Reports are untrusted input even when they came from a configured provider. Treating the display path as authorization would expose unrelated files.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/read-report.ts` — Resolve by project, run and linked artifact ID. Verify reader access and content hash at every open. Follow authorized parent links only and cap recursive traversal.
2. `src/presentation/run/ReportView.tsx` — Render inert Markdown with raw HTML, remote images and executable link schemes disabled. Show producing role, input references and current verification status.
3. `tests/support/report-fixtures.ts` — Substitute a parent, tamper with the final report, revoke membership during a read and include hostile links. Verify no stale content remains visible and the journal stays unchanged.

## Integration checkpoint

Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/inspect-artifacts.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ReportView.availability](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no external action runs and missing, changed or denied evidence is clearly distinguished. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/report-fixtures.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of ReportView defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A16, A17, A21 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No integrity repair by filename substitution or automatic external navigation.
