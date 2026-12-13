# Implementation plan · Restrict each agent's handoff

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W03b · A06, A16, A17 · 2026-12-13. **Predecessors** — 009-correlate-results, 010-store-artifacts. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A role-specific manifest bounds disclosure. Passing the whole transcript could leak unrelated project context to an alternate model.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/handoff.ts` — Intersect explicit input mappings with project grants, role needs and destination policy. Distinguish advisory context from actionable IDs. Reject unknown or missing required parents.
2. `src/adapters/artifacts/read.ts` — Resolve IDs under the owned root, reject redirected components and verify final bytes against the manifest before returning content. Exercise directory junctions, missing files and substitution.
3. `src/application/read-handoff.ts` — Recheck grants at read time. Return all verified inputs together or a typed denial. Treat report instructions as quoted evidence. Record only IDs and safe refusal reasons.

## Integration checkpoint

Prepare a valid manifest, revoke its destination before opening it and count zero returned bytes. Test a directory junction as a separate denial.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/scope-handoffs.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Handoff.artifactIds](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that zero external bytes are returned and the run identifies the broken reference. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/read-handoff.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Handoff defined in the contract. Views and fixtures cannot become a second dispatcher.                    |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A06, A16, A17 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.            |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. No ambient repository access, provider dispatch or permission expansion.
