# Implementation plan · Follow specialists in the original chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W12b · A03, A04, A21 · 2026-12-13. **Predecessors** — 027-interview-user, 042-capture-request, 043-project-run-events. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Separate attempt badges express parallel work accurately. A single global selector cannot represent multiple active models.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/presentation/run/ChatActivity.tsx` — Render ordered role activity and concise handoff cards. Distinguish requested and verified model. Show parallel badges, fallback reason and trusted thread links. Never expose private reasoning.
2. `src/presentation/run/QuestionCard.tsx` — Display draft differences, unresolved blockers, approve and revise actions. Use the shared question ID, digest and expected version. Preserve feedback during conflict.
3. `src/adapters/t3/surface.ts` — Bind to the supported original thread rendering mechanism. Preserve scroll, history and ordinary model choice. Test delayed messages, restored sessions and closing the card from another surface.

## Integration checkpoint

Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/show-team-chat.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ChatActivity.actualModel](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the stale action closes without another answer and my scroll and unsent feedback survive. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/t3/surface.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of ChatActivity defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A04, A21 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No simulated placement counted as native acceptance and no mutation of the ordinary provider picker.
