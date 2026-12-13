# Implementation plan · Rerun a historical workflow

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13b · A07, A14, A22 · 2026-12-13. **Predecessors** — 012-start-run, 016-control-run, 023-fallback-models, 047-browse-history. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

An old approval authorizes only its original subject. A fresh run must pass preflight again even when its team bytes are unchanged.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/restart.ts` — Derive actions from terminal state, pause reason, effect reconciliation and available snapshots. Resume preserves cursor. Retry adds an attempt. Rerun and latest always request a different run ID.
2. `src/application/restart.ts` — Compare selected revision and current capability inventory. Rebind permissions, provider and baseline explicitly. Reuse idempotent start for new runs and retain the predecessor link.
3. `src/presentation/run/RestartDialog.tsx` — Show a revision and grant comparison before confirming. Test archived templates, repeated clicks, lost responses and a superseded latest version.

## Integration checkpoint

Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/rerun-snapshot.test.ts`.

## Failure and recovery

Protect the identity and constraints in [RestartChoice.mode](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the affected option is blocked with a reason and no grant is reused. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/run/RestartDialog.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of RestartChoice defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A07, A14, A22 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No alteration of historical results or reuse of old execution credentials.
