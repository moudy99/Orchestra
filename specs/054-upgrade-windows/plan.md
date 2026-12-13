# Implementation plan · Recover installation and upgrades

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W14b · A02, A08, A24 · 2026-12-13. **Predecessors** — 025-persist-run-state, 047-browse-history, 053-install-windows. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A package rollback alone cannot reverse schema changes. Compatible binaries and verified recoverable data must be considered together.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `installer/windows/preflight.ts` — Invalidate stale host proof on reconnect, acquire a lifecycle lock and quiesce owned work. Reconcile any uncertain writer before permitting data changes.
2. `installer/windows/upgrade.ts` — Verify an openable consistent backup. Apply ordered migrations once, atomically switch the payload reference and record each stage. Restore old data only when no newer writes would be lost.
3. `installer/windows/repair.ts` — Compare actual registration and manifest, recover from each interruption and reopen incompatible data read-only. Verify no T3 downgrade or channel change and preserve a forward-repair path.

## Integration checkpoint

Write one valid post-upgrade record, fail verification and compare the retained data with the old snapshot. Require forward repair before new work.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/upgrade-windows.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Upgrade.stage](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that new work is suspended and recoverable data and ordinary chat are preserved. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `installer/windows/repair.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Upgrade defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A02, A08, A24 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No background auto-update service or host downgrade.
