# Implementation plan · Resolve role permissions and prompts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W06a · A03, A17 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 011-scope-handoffs, 012-start-run. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A prompt can guide a model but cannot enforce tool isolation. Require independent provider capability evidence before any real call.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/t3/models.ts` — Read a supplied capability inventory. Resolve instance and model by stable IDs and supported options. Reject missing model slots, unknown options and unresolved bindings.
2. `src/domain/binding.ts` — Apply assignment overrides over role defaults. Intersect project policy, user grants, host capabilities, role ceiling and skill requirements. Never promote brief text to a system prompt.
3. `src/application/preflight.ts` — Resolve versioned AGENT.md, SYSTEM.md and scoped skill bytes from the approved library. Freeze effective digests and show grants before dispatch. Recheck revocation before every send.

## Integration checkpoint

Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/bind-roles.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Binding.skillDigests](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the unmet capability is visible and no project context is sent. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/preflight.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Binding defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A17 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No credential storage, live provider invocation or fallback dispatch.
