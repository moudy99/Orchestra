# Implementation plan · Remove Orchestra without disturbing T3

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W14b · A23, A25 · 2026-12-13. **Predecessors** — 050-remove-history, 053-install-windows, 054-upgrade-windows. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A per-user uninstall must not infer ownership from a directory prefix. Explicit inventory protects user data and independent application updates.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `installer/windows/inventory.ts` — Compare registration identity, current file targets and owned payload inventory. Reject ambiguous links and unknown files. List retained reports and user work separately.
2. `installer/windows/uninstall.ts` — Stop only owned workers, reconcile uncertain writes, unregister the exact contribution and remove verified owned payloads. Delegate optional evidence removal to the existing confirmed policy.
3. `installer/windows/verify-removal.ts` — Rerun after partial removal. Compare ordinary chat, settings, profile state, updater and dirty paths to baseline. Surface any leftover resource without expanding cleanup.

## Integration checkpoint

Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/uninstall-windows.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Uninstall.dataChoice](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that it stops safely, leaves unknown data intact and identifies the remaining item. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `installer/windows/verify-removal.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Uninstall defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A23, A25 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No deletion of T3 profiles, user repositories, active evidence or unrelated processes.
