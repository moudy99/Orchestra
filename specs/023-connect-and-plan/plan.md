# Implementation plan · Connect agents, clarify scope and plan work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W06a, W07a, W07b · A03, A04, A05, A06, A08, A13, A17 · 2026-12-14. **Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 007-approve-scope, 011-scope-handoffs, 016-control-run, 017-score-reviews, 019-validate-defects, 021-bind-models (role bindings and fallback), 022-own-runs (the persisted run journal). Verify their behavior on current main before implementation. Rebase onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why a completed thread proves nothing alone, drafts carry explicit deltas and plans prove coverage.

Build in order: the T3 connection (US1–US3), then the interview (US4–US6), then plans (US7–US9). For local ownership first integrate the local channel of 022-own-runs (US7–US9). For host ownership those stories are inapplicable.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Connection work uses a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Interview and plan work use deterministic fixtures with no host mutation, network access or paid model.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. Connection: `src/adapters/t3/assignment.ts`, `src/adapters/t3/events.ts`, then `src/entrypoints/t3.ts`.
2. Interview: `src/domain/requirements.ts`, `src/application/interview.ts`, then `src/application/answer.ts`.
3. Plan: `src/adapters/contracts/plan.ts`, `src/domain/plan.ts`, then `src/application/record-plan.ts`.

[Tasks](tasks.md) carry the detailed rules for each step.

## Integration checkpoints

Pass the US3 check before the interview, the US6 check before plans and the US9 check before reserving implementation. For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/host.md` for the connection and `git show docs/orchestra-product-plan:docs/implementation/engine.md` for the interview and plans. Keep the public acceptance boundary in `tests/connect-and-plan.test.ts`.

## Failure and recovery

Protect the constraints in [HostTurn.turnRef, Draft.criteria and Plan.tasks](data-model.md). Reproduce US2, US5 and US8 before wiring the final boundaries. Compare before and after evidence against the refusals in the [contract](contracts/behavior.md). Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/entrypoints/t3.ts`, `src/application/answer.ts` and `src/application/record-plan.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Fixtures first. Live evidence only on a supported, authorized and cleaned-up profile. |
| II · Single authority | Use the owners of HostTurn, Draft and Plan defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A04, A05, A06, A08, A13, A17 within this feature’s boundary using US1–US9. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No composer installation, credentials in snapshots or writable production agents. No codebase edits or plans before approval. No execution of planned commands, Git edits or automatic user consent.
