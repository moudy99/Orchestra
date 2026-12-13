# Implementation plan · Connect a local owner when required

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A03, A04, A07, A14, A17, A21 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 024-select-run-owner, 025-persist-run-state. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A standalone process cannot confer host integration rights. Select this branch only if local execution and supported authenticated bridging are both proved.

If 024 selected the host owner, record this spec as inapplicable and omit its implementation. For the local route, complete this branch immediately after 025, before wiring 026.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/windows/frames.ts` — Bound incoming messages before allocation. Decode four-byte little-endian length plus strict UTF-8 JSON up to 1 MiB. Test partial reads, combined frames, malformed encoding and truncated payloads.
2. `src/adapters/windows/bridge.ts` — Require supported host bridging, a local-only per-user pipe, access checks and verified session identity. Recheck project authorization per request, revoke streams on disconnect and transfer artifacts by bounded ID reads.
3. `src/entrypoints/local.ts` — Wire a single per-user owner with the existing command, snapshot, receipt and subscription boundaries. Bound replay buffers and refresh on gaps. Skip this feature entirely if host durability qualifies.

## Integration checkpoint

Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/bridge-local-owner.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Frame.protocol](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no project data is read and no work is scheduled. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/entrypoints/local.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of Frame defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A04, A07, A14, A17, A21 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Conditional work only. Do not introduce an open web listener, second writable journal or new UI shell.
