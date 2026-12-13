# Implementation plan · Verify one local implementation commit

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W08b · A08, A14, A15 · 2026-12-13. **Predecessors** — 014-claim-assignments, 029-isolate-workspace. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A branch tip alone cannot identify who wrote a commit. Separate effect evidence prevents adopting an unrelated change on restart.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/change.ts` — Compare permitted paths, staged modes, unexpected deletions, proposed tree and actual check evidence. Require a changed tree. Reject secret-bearing files and unapproved tools.
2. `src/adapters/git/commit.ts` — Record the operation key and expected tree before executing the single authorized local commit. Preserve hook policy. Inspect actual parent, tree and diff independently after success.
3. `src/application/reconcile-write.ts` — Recheck lease and barrier before sending. On reconnect adopt only matching operation, parent and tree evidence. Pause ambiguous writes. Link implementation.md and invalidate every old clearance.

## Integration checkpoint

Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/verify-commit.test.ts`.

## Failure and recovery

Protect the identity and constraints in [WriteIntent.parentSha](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no unverified revision is accepted and all pending user changes remain available. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/reconcile-write.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of WriteIntent defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A08, A14, A15 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No remote publication or deleting failed work. Host commits and local commits must be mutually exclusive.
