# Implementation plan · Import and export a portable team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W11a · A17, A18, A19 · 2026-12-13. **Predecessors** — 036-manage-library. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A self-contained document can be verified before any file access. Provider labels can travel while local authorization cannot.

## Technical context

Use the existing TypeScript core for commands and projections. Bind React only at the approved presentation boundary. Test with an injected client and keyboard-accessible controls. Use Playwright for the authorized UI journey. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/portable-team.ts` — Decode one size-bounded JSON document. Validate the version, exact fields, referenced asset hashes and unique logical names. Reject path traversal, links and executable conditions.
2. `src/application/exchange-workflow.ts` — Export an allowlist of revision content only. Strip machine identity, grants, history, local paths and authentication. Import as an untrusted new draft and compile before publish.
3. `src/presentation/designer/ImportPreview.tsx` — Show differences, missing bindings, requested capabilities and name collisions. Confirm explicitly. Cancel leaves the library unchanged. Verify exported bytes against a synthetic secret sentinel.

## Integration checkpoint

Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/exchange-workflows.test.ts`.

## Failure and recovery

Protect the identity and constraints in [PortableTeam.assets](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the invalid field is identified and no existing workflow changes. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/presentation/designer/ImportPreview.tsx`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of PortableTeam defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A17, A18, A19 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No automatic installation of tools, skills from remote URLs or automatic publication.
