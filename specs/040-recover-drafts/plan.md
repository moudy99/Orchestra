# Implementation plan · Recover unfinished editor work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11b · A18, A20 · 2026-12-13. **Predecessors** — 036-manage-library, 039-edit-routes. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A successful response for a prior edit is insufficient to mark newer work saved. Generation and parent solve different races.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/presentation/designer/EditorPage.tsx` — Render saved, dirty, validating, saving, conflict and failed states. Keep the last saved revision separate. Confirm destructive navigation and restore focus after returning.
2. `src/application/recover-draft.ts` — Scope local recovery to actor, project and workflow. Persist edits independently of published history. Compare generation and parent before acknowledging any late save.
3. `src/presentation/designer/Preview.tsx` — Run the shared compiler with synthetic successes, refusals, loops and join delays. Show paths and exhaustion reasons. Test recovery after refresh, failed persistence and a stale parent.

## Integration checkpoint

Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/recover-drafts.test.ts`.

## Failure and recovery

Protect the identity and constraints in [EditorDraft.generation](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that a comparison preserves both versions and offers reapplication or a separate copy. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/designer/Preview.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of EditorDraft defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A18, A20 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No provider requests or changes to active runs.
