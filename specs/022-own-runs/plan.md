# Implementation plan · Own and persist each run durably

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A03, A04, A07, A08, A14, A16, A17, A21 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 013-journal-transitions, 015-accept-results, 016-control-run. Verify their behavior on current main before implementation. Rebase onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why there is one owner, one journal authority and a conditional local channel.

Build in order: owner selection (US1–US3), then the journal (US4–US6), then the local channel (US7–US9). If the owner decision selects the host owner, record US7–US9 as inapplicable and omit their implementation. For the local route, complete the channel right after the journal, before wiring 023-connect-and-plan.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Journal work uses deterministic fixtures with no host mutation, network access or paid model. Owner and channel work use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. Owner: `tests/support/owner-contract.ts`, `src/application/select-owner.ts`, then the decision table in `docs/ARCHITECTURE.md`. If neither owner qualifies keep simulation and disable writable execution.
2. Journal: `tests/journal-conformance.test.ts`, `src/adapters/journal/index.ts`, then `src/application/recover.ts`.
3. Local channel: `src/adapters/windows/frames.ts`, `src/adapters/windows/bridge.ts`, then `src/entrypoints/local.ts`, skipped if host durability qualifies.

[Tasks](tasks.md) carry the detailed rules for each step.

## Integration checkpoints

Pass the US3 check before the journal, the US6 check before the channel and the US9 check before wiring 023-connect-and-plan. For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md`. Keep the public acceptance boundary in `tests/own-runs.test.ts`.

## Failure and recovery

Protect the constraints in [OwnerProof.verdict, JournalVersion.schemaVersion and Frame.protocol](data-model.md). Reproduce US2, US5 and US8 before wiring the final boundaries. Compare before and after evidence against the refusals in the [contract](contracts/behavior.md). Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `docs/ARCHITECTURE.md`, `src/application/recover.ts` and `src/entrypoints/local.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Fixtures first. Live evidence only on a supported, authorized and cleaned-up profile. |
| II · Single authority | Use the owners of OwnerProof, JournalVersion and Frame defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A04, A07, A08, A14, A16, A17, A21 within this feature’s boundary using US1–US9. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. This investigation does not install a new runner. No fallback from a failed migration to an empty database. No open web listener, second writable journal or new UI shell.
