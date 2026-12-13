# Implementation plan · Submit exactly one team request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W12a · A01, A07, A20 · 2026-12-13. **Predecessors** — 012-start-run, 022-bind-roles, 041-register-composer. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

An optimistic clear loses a user draft when dispatch fails. Clearing by matching receipt protects text written after Send.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/presentation/composer/StartReview.tsx` — Display pinned workflow, fallback destinations, grant summary, workspace and unresolved warnings. Require explicit confirmation. Preserve multiline and composition-key behavior.
2. `src/application/submit.ts` — Issue one stable request key and choose exactly one supported delivery path. Recheck grant, project, selected revision and attachment identity at acceptance. Resolve unknown responses by receipt.
3. `src/adapters/t3/surface.ts` — Verify exclusive send handling. Disable Orchestra submission if the host cannot claim the send once. Compare Off mode, IME, double Enter, edited text, changed thread and rejected start.

## Integration checkpoint

Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/capture-request.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Submission.draftGeneration](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no work starts against the wrong project and unsent edits remain recoverable. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/t3/surface.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Submission defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A01, A07, A20 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No changes to ordinary T3 input handling while off and no implicit cancellation when changing mode.
