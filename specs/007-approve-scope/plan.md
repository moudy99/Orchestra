# Implementation plan · Approve one requirements draft

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W02a · A04, A05, A07 · 2026-12-13. **Predecessors** — Independent against the existing v1 baseline. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A receipt resolves a lost response even after Q2 closes. A version check first would incorrectly reject that retry.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/answer.ts` — Decode a strict versioned command. Reject identity, permissions, unknown fields and unsafe versions. Derive the actor and project from the trusted session.
2. `src/domain/approval.ts` — Compare actor, project, run, open question, version and digest. Return denied, stale, incomplete or the next interview or plan intent keyed by run and question.
3. `src/application/answer.ts` — Look up the actor-scoped receipt before checking version. Compare request digest, then atomically close Q2, save the answer and reserve one intent. Inject a rollback in a copy-on-write fake.

## Integration checkpoint

Race different request keys at version 8. Commit one answer and reject the stale loser. Inject failure after reserving the action and require a complete rollback.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/approve-scope.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Answer.choice](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that Q2 stays open, no action is reserved and the owner can still revise D2. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/answer.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Answer defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A04, A05, A07 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Actual Planner dispatch, persistent storage and T3 authentication are separate features.
