# Implementation plan · Follow live runs and configure project defaults

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11a, W12b–W13a · A03, A04, A13, A14, A17, A20, A21, A22 · 2026-12-14. **Predecessors** — 016-control-run, 021-bind-models, 023-connect-and-plan, 025-complete-runs, 026-define-teams, 028-start-runs. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. For US1–US6 use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. For US7–US9 use deterministic fixtures with no host mutation, network access or paid model, and keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

Chat (US1–US3) comes first, the Workflow tab (US4–US6) shares its question card and settings (US7–US9) are independent of both.

1. `src/presentation/run/ChatActivity.tsx` — Render ordered role activity and concise handoff cards. Distinguish requested and verified model. Show parallel badges, fallback reason and trusted thread links. Never expose private reasoning.
2. `src/presentation/run/QuestionCard.tsx` — Display draft differences, unresolved blockers, approve and revise actions. Use the shared question ID, digest and expected version. Preserve feedback during conflict.
3. `src/adapters/t3/surface.ts` — Bind to the supported original thread rendering mechanism. Preserve scroll, history and ordinary model choice. Test delayed messages, restored sessions and closing the card from another surface.
4. `src/application/views.ts` — Project frozen labels, actual edges taken, active assignments, join counts, charged budgets and permitted commands. Link question and artifact IDs to the same committed version.
5. `src/presentation/run/WorkflowView.tsx` — Render path and keyboard list from the same snapshot. Separate selected history from current position. Offer authorized pause, resume, cancel and targeted retry with pending and refusal states.
6. `src/presentation/run/VisitDetails.tsx` — Show each attempt, model transfer, remaining members and disposition. Share the question card with Chat. Test selection retention, long text, reduced motion and focus restoration.
7. `src/domain/settings.ts` — Validate defaults against the authorized project catalog, finite caps and supported capabilities. Resolve effective settings from project, role and explicit step choices under the grant ceiling.
8. `src/application/update-settings.ts` — Save with an expected version and opaque credential references only. Apply new defaults to future starts. Revalidate reduced grants immediately before pending work.
9. `src/presentation/designer/ProjectSettings.tsx` — Show destination, access and budget differences. Keep Orchestra off until explicitly selected. Exercise revoked providers, stale settings windows and loss of access without exposing raw keys.

## Integration checkpoint

Run the US3, US6 and US9 regressions from the [contract](contracts/behavior.md) against one live Full Team fixture.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. Keep the public acceptance boundaries in `tests/show-team-chat.test.ts`, `tests/inspect-workflow.test.ts` and `tests/configure-project.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ChatActivity.actualModel, VisitView.visitId and ProjectSettings.revision](data-model.md). Reproduce US2, US5 and US8 before wiring each final boundary. Compare before and after evidence for each refusal. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/t3/surface.ts`, `src/presentation/run/VisitDetails.tsx` and `src/presentation/designer/ProjectSettings.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Follow the fixture and live-evidence rules in the technical context. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owners of ChatActivity, VisitView and ProjectSettings defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A04, A13, A14, A17, A20, A21, A22 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused tests, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
