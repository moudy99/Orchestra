# Implementation plan · Freeze a run at submission

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W04a · A07, A18 · 2026-12-13. **Predecessors** — 007-approve-scope, 010-store-artifacts. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Snapshots preserve reproducibility. Late resolution against the current library would alter an in-flight run.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/start.ts` — Reject unknown fields and unverified attachments. Normalize object key order, preserve ordered arrays, reject nonfinite values and hash the versioned request.
2. `src/application/start.ts` — Resolve revision, bindings, skill and prompt digests, consent, budgets, workspace and trusted actor. Use one fake transaction for receipt, immutable snapshot, initial event and interview intent.
3. `tests/support/run-store.ts` — Implement an isolated transactional fake with compare-and-set and rollback. Race two starts and mutate the latest template after commit. Compare original receipt before recalculating preflight.

## Integration checkpoint

Publish revision 4 after revision 3 was accepted. Retry the original and separately submit a new request. Assert two distinct run IDs and no third interview.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/start-run.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Start.requestId](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the original run stays unchanged and a conflict explains why a new key is needed. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/run-store.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Start defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A07, A18 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No real database selection, provider calls or composer controls.
