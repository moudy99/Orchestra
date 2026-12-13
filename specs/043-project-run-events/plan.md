# Implementation plan · Rebuild one consistent run view

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W12b · A03, A14, A21 · 2026-12-13. **Predecessors** — 013-journal-transitions, 015-accept-results, 026-connect-t3-agents. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

One contiguous cursor prevents chat and workflow from diverging. Rebuilding a projection must never resubmit an operation.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/views.ts` — Reduce committed batches into a read-only snapshot. Group by visit and attempt. Project terminal state, questions, active model identities and counters. Ignore exact repeats and flag conflicting duplicates.
2. `src/application/subscribe.ts` — Acquire a snapshot and buffered changes without a subscription gap. Resume after its high-water mark. Fetch missing ranges, bound the queue and replace the snapshot on overflow or expired history.
3. `src/adapters/t3/subscriptions.ts` — Share one subscription per project and run. Dispose on access loss or project switch. Prevent ephemeral tokens or late superseded events from changing a committed decision.

## Integration checkpoint

Overflow a bounded subscriber buffer during snapshot hydration. Request a fresh high-water mark and compare the open question, active bindings and head.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/project-run-events.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ViewCursor.sequence](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that later updates are held until a verified snapshot replaces the inconsistent view. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/t3/subscriptions.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of ViewCursor defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A14, A21 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No mutation of the event journal, durable retry policy or host-specific UI styling.
