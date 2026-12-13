# Implementation plan · Save immutable handoff evidence

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W03a · A06, A16 · 2026-12-13. **Predecessors** — 008-decode-reports. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A durable reference follows byte verification. Treating file existence as acceptance would allow a partial write to satisfy a gate.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/artifacts/markdown.ts` — Render approved structured fields as inert Markdown. Map kind to a fixed filename, keep each visit separate and hash structured and rendered bytes independently.
2. `src/adapters/artifacts/store.ts` — Use an owned root outside Git, server-generated IDs and exclusive staging. Flush and close, verify bytes, publish without overwriting and return a manifest candidate.
3. `src/application/save-artifact.ts` — Persist an intent before staging. Link both digests only after verification and reconcile interrupted stages by intent identity. Reject an existing mismatched destination. Inject disk failure at each step.

## Integration checkpoint

Inject interruption after staging, after finalization and after linking. Compare structured and Markdown digests. Hold a conflicting prior file byte-for-byte.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/store-artifacts.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Artifact.digest](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that unlinked bytes cannot count as complete and matching evidence can be linked once. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/save-artifact.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Artifact defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A06, A16 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Reading arbitrary user paths, remote storage and report sharing are excluded.
