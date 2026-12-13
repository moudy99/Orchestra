# Implementation plan · Register Orchestra beside the model picker

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W12a · A01, A02, A20 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 033-finalize-run, 040-recover-drafts. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A working library command cannot prove a bundled composer contribution. Without an approved hook this feature remains blocked after fixture work.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/t3/surface.ts` — Require a positive 001 registration verdict for the connected pair. Bind registration and disposal through the supported contribution contract. Prevent duplicate listeners across remount and project changes.
2. `src/presentation/composer/OrchestraAction.tsx` — Expose keyboard accessible Off, Choosing and Ready states beside model controls. Scope opt-in to the current project and thread. Preserve host-owned draft and provider selection.
3. `src/presentation/composer/FlowPicker.tsx` — Offer the starter, recent revisions, search and Create. Return to the original thread and restore focus on dismissal. Verify no duplicate action after restart or removal.

## Integration checkpoint

Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/register-composer.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Contribution.surfaceId](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that ordinary chat still works and no alternate frontend is installed. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/composer/FlowPicker.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Contribution defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01, A02, A20 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No DOM injection, host patch, overlay, automatic frontend replacement or provider-only simulation of the button.
