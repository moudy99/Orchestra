# Implementation plan · Connect a verified T3 assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W06a · A03, A04, A08, A13, A17 · 2026-12-13. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 022-bind-roles, 023-fallback-models, 025-persist-run-state. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A completed child thread does not by itself establish a verified model, human decision or external effect. Record each independently.

For local ownership first integrate 052-bridge-local-owner. For host ownership skip 052.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/t3/assignment.ts` — Use the supported interface proved by 001. Map project or compatible thread, workspace, allowed mode, separate prompt channel, brief, typed returns and model options. Fail preflight on unsupported guarantees.
2. `src/adapters/t3/events.ts` — Translate host progress and terminal events with source identity. Account for host retries and schema corrections in one ledger. Map optional question responses to the trusted answer path only with actor proof.
3. `src/entrypoints/t3.ts` — Inject one selected journal and dispatcher. Keep host Effect and Schema values at the edge. Dispose listeners on disconnect, reconcile before retry and test two fake roles before authorized read-only trials.

## Integration checkpoint

Deliver one result after disposal and repeat through a new session. Assert one accepted result and count all host-managed corrections against the same budget.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/connect-t3-agents.test.ts`.

## Failure and recovery

Protect the identity and constraints in [HostTurn.turnRef](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the run pauses for reconciliation and neither a repeated effect nor approval is accepted. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/entrypoints/t3.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. |
| II · Single authority | Use the owner of HostTurn defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A04, A08, A13, A17 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No composer installation, credentials in snapshots or writable production agents.
