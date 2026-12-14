# Implementation plan · Recover drafts and start runs from the composer

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11b–W12a · A01, A02, A07, A18, A20 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 012-start-run, 021-bind-models, 025-complete-runs, 026-define-teams, 027-author-teams. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why drafts, registration and submission each need their own boundary.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. For US1–US3 use deterministic fixtures with no host mutation, network access or paid model. For US4–US9 use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

Drafts (US1–US3) come first, registration (US4–US6) opens the recovered team from the composer and submission (US7–US9) claims the registered send.

1. `src/presentation/designer/EditorPage.tsx` — Render saved, dirty, validating, saving, conflict and failed states. Keep the last saved revision separate. Confirm destructive navigation and restore focus after returning.
2. `src/application/recover-draft.ts` — Scope local recovery to actor, project and workflow. Persist edits independently of published history. Compare generation and parent before acknowledging any late save.
3. `src/presentation/designer/Preview.tsx` — Run the shared compiler with synthetic successes, refusals, loops and join delays. Show paths and exhaustion reasons. Test recovery after refresh, failed persistence and a stale parent.
4. `src/adapters/t3/surface.ts` — Require a positive 001 registration verdict for the connected pair. Bind registration and disposal through the supported contribution contract. Prevent duplicate listeners across remount and project changes.
5. `src/presentation/composer/OrchestraAction.tsx` — Expose keyboard accessible Off, Choosing and Ready states beside model controls. Scope opt-in to the current project and thread. Preserve host-owned draft and provider selection.
6. `src/presentation/composer/FlowPicker.tsx` — Offer the starter, recent revisions, search and Create. Return to the original thread and restore focus on dismissal. Verify no duplicate action after restart or removal.
7. `src/presentation/composer/StartReview.tsx` — Display pinned workflow, fallback destinations, grant summary, workspace and unresolved warnings. Require explicit confirmation. Preserve multiline and composition-key behavior.
8. `src/application/submit.ts` — Issue one stable request key and choose exactly one supported delivery path. Recheck grant, project, selected revision and attachment identity at acceptance. Resolve unknown responses by receipt.
9. `src/adapters/t3/surface.ts` — Verify exclusive send handling. Disable Orchestra submission if the host cannot claim the send once. Compare Off mode, IME, double Enter, edited text, changed thread and rejected start.

## Integration checkpoint

Run the US3, US6 and US9 regressions from the [contract](contracts/behavior.md) against one recovered Full Team draft.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. Keep the public acceptance boundaries in `tests/recover-drafts.test.ts`, `tests/register-composer.test.ts` and `tests/capture-request.test.ts`.

## Failure and recovery

Protect the identity and constraints in [EditorDraft.generation, Contribution.surfaceId and Submission.draftGeneration](data-model.md). Reproduce US2, US5 and US8 before wiring each final boundary. Compare before and after evidence for each refusal. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/designer/Preview.tsx`, `src/presentation/composer/FlowPicker.tsx` and `src/adapters/t3/surface.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Follow the fixture and live-evidence rules in the technical context. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owners of EditorDraft, Contribution and Submission defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01, A02, A07, A18, A20 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused tests, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
