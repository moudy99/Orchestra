# Implementation plan · Edit agents and step overrides

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11b · A18, A20 · 2026-12-13. **Predecessors** — 022-bind-roles, 036-manage-library. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A step override needs its own identity since Staff performs two distinct evaluations. Editing the role directly changes both assignments.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/presentation/designer/reducer.ts` — Represent role edits separately from step overrides. Keep undo history keyed by stable IDs. Resetting an override restores inheritance without mutating the base role.
2. `src/presentation/designer/Inspector.tsx` — Add accessible controls for names, separate system text, ordered skill references, tool ceiling, report kind, primary model and editable fallback sequence. Preview inherited and resolved values.
3. `src/application/preview-assignment.ts` — Call the shared binding and compiler policies on synthetic assignments. Return field pointers for blank prompts, duplicate candidates, unknown skills and access conflicts. Make no provider calls.

## Integration checkpoint

Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/edit-assignments.test.ts`.

## Failure and recovery

Protect the identity and constraints in [AssignmentDraft.alternates](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that an accessible error points to the affected control and the draft remains editable. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/preview-assignment.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of AssignmentDraft defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A18, A20 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No API-key editor and no live role execution in preview.
