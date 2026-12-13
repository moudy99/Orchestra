# Implementation plan · Inspect the live Workflow tab

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W13a · A14, A20, A21 · 2026-12-13. **Predecessors** — 016-control-run, 043-project-run-events, 044-show-team-chat. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Node identity alone loses earlier visits after a repeat. A stable visit selection preserves evidence during live updates.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/views.ts` — Project frozen labels, actual edges taken, active assignments, join counts, charged budgets and permitted commands. Link question and artifact IDs to the same committed version.
2. `src/presentation/run/WorkflowView.tsx` — Render path and keyboard list from the same snapshot. Separate selected history from current position. Offer authorized pause, resume, cancel and targeted retry with pending and refusal states.
3. `src/presentation/run/VisitDetails.tsx` — Show each attempt, model transfer, remaining members and disposition. Share the question card with Chat. Test selection retention, long text, reduced motion and focus restoration.

## Integration checkpoint

Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/inspect-workflow.test.ts`.

## Failure and recovery

Protect the identity and constraints in [VisitView.visitId](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the blocker names the outstanding assignment and no new action is sent. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/run/VisitDetails.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of VisitView defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A14, A20, A21 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No editing the pinned workflow or running commands from a diagram.
