# Implementation plan · Remove selected inactive history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13b · A16, A23, A25 · 2026-12-13. **Predecessors** — 047-browse-history, 049-export-evidence. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Physical deletion cannot be rolled back. A durable plan and rechecked ownership prevent an interrupted operation from widening its scope.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/retention.ts` — Partition active, referenced, unknown and exclusively owned records. Preserve worktrees, user files, exports and other project roots. Require explicit confirmation tied to the preview.
2. `src/application/remove-history.ts` — Recheck membership, version, activity and reference counts. Tombstone eligible records before unlinking only verified owned paths. Journal progress for interrupted cleanup.
3. `src/presentation/run/RemovalPreview.tsx` — Display exactly what remains and why. Verify cancellation, a shared artifact, a resumed run, external path replacement and retry after one unlink failure in a temporary root.

## Integration checkpoint

Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/remove-history.test.ts`.

## Failure and recovery

Protect the identity and constraints in [RemovalIntent.exclusiveIds](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that cleanup stops before touching protected files and the changed inventory is shown. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/run/RemovalPreview.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of RemovalIntent defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A16, A23, A25 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No unattended expiry period, workspace deletion or account cleanup.
