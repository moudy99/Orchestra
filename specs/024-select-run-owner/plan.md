# Implementation plan · Verify a single durable execution owner

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A03, A07, A08, A14 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 013-journal-transitions, 015-accept-results, 016-control-run. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Two independent retry owners could dispatch the same change. A negative result is a valid decision and must block subsequent live integration.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `tests/support/owner-contract.ts` — Turn the in-memory conformance cases into a reusable harness for atomic receipts, conditional writes, ordered scans, stop barriers, contention and restart.
2. `src/application/select-owner.ts` — Prefer a proven durable T3 owner. Consider a local owner only with supported safe dispatch, lookup, cancellation, data access and trusted answers. Persist the selection per run and reject mid-run switches.
3. `docs/ARCHITECTURE.md` — Record a decision table with redacted evidence and recovery tradeoffs. Run cases against disposable candidates when authorized. If neither qualifies keep simulation available and disable writable execution.

## Integration checkpoint

Run the same contract with a simulated host that lacks a cross-run lease and another that lacks actor evidence. Require both failures to name the exact capability.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/select-run-owner.test.ts`.

## Failure and recovery

Protect the identity and constraints in [OwnerProof.verdict](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the unsupported route stays disabled and a missing capability is named. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `docs/ARCHITECTURE.md`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of OwnerProof defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A07, A08, A14 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Separate composer feasibility from execution ownership. This investigation does not install a new runner.
