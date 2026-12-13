# Implementation plan · Configure team defaults and grants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11a · A13, A17, A20, A22 · 2026-12-13. **Predecessors** — 022-bind-roles, 036-manage-library, 043-project-run-events. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Per-project preferences prevent an approved provider for one repository from automatically receiving another project’s context.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/settings.ts` — Validate defaults against the authorized project catalog, finite caps and supported capabilities. Resolve effective settings from project, role and explicit step choices under the grant ceiling.
2. `src/application/update-settings.ts` — Save with an expected version and opaque credential references only. Apply new defaults to future starts. Revalidate reduced grants immediately before pending work.
3. `src/presentation/designer/ProjectSettings.tsx` — Show destination, access and budget differences. Keep Orchestra off until explicitly selected. Exercise revoked providers, stale settings windows and loss of access without exposing raw keys.

## Integration checkpoint

Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/configure-project.test.ts`.

## Failure and recovery

Protect the identity and constraints in [ProjectSettings.revision](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that new disclosure is prevented and the user sees which binding needs attention. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/designer/ProjectSettings.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of ProjectSettings defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A13, A17, A20, A22 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No account provisioning, plain-text secrets or new retention defaults.
