# Implementation plan · Claim and dispatch one assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04b · A03, A08 · 2026-12-13. **Predecessors** — 009-correlate-results, 013-journal-transitions. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

The operation represents an intended effect while attempts represent deliveries. Treating every retry as new work could duplicate a commit.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/ports/dispatch.ts` — Describe the accepted, rejected, result and uncertain outcomes. Pass a scoped assignment and stable effect key. Inject a fake dispatcher with controlled delivery and a call counter.
2. `src/application/dispatch.ts` — Claim one intent conditionally, recheck the barrier and grants, record sending, dispatch outside the transaction and persist the external reference when available.
3. `src/application/recover.ts` — Release only a proven unsent claim. Look up sent work by its original key. Adopt known results, pause an unknown writer and reject a superseded claim token.

## Integration checkpoint

Expire a proven unsent claim and grant a replacement. Resume the first worker. Count zero requests from the superseded token and exactly one from its replacement.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/claim-assignments.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Attempt.status](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the operation is marked uncertain and zero blind resends occur. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/recover.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Attempt defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A08 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No real T3 dispatch or assumption that transport failure means nothing happened.
