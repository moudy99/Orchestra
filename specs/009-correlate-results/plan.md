# Implementation plan · Correlate replies to the active attempt

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W02b · A03, A05, A10 · 2026-12-13. **Predecessors** — 008-decode-reports. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Thread labels and model names can repeat. Correlation by persisted attempt and source survives a display-name change.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/delivery.ts` — Decode the provider event independently of its payload and look up the trusted dispatch mapping by source and external reference. Treat self-reported model identity as unverified.
2. `src/domain/correlation.ts` — Compare the entire assignment tuple, active head where required and ordered parent digests. Distinguish current, duplicate, conflicting replay, stale and unattributed.
3. `src/application/classify-result.ts` — Return a typed receipt proposal for current evidence, expose only safe metadata for rejected events and leave cursor mutation to the transaction owner. Test cross-project collisions.

## Integration checkpoint

Replay E7 from a different trusted source, then reuse the original key with changed bytes. Verify source isolation and an immutable original digest.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/correlate-results.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Delivery.eventId](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that it is classified as stale with zero progress on H2. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/classify-result.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Delivery defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A03, A05, A10 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No new scheduler, subscriptions or live provider requests.
