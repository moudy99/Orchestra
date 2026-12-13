# Implementation plan · Adjudicate tester defects

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W05b · A11, A12 · 2026-12-13. **Predecessors** — 018-join-testers. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Matching titles alone would combine unrelated defects. Keeping raw occurrences permits later adjudication without erasing prior decisions.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/issues.ts` — Index every occurrence by source report and local ID. Link aliases only with compatible criterion, failing behavior and reproduction. Keep conflicting matches open.
2. `src/domain/defect-decisions.ts` — Require one disposition per canonical issue and exact coverage of source observations. Route every valid defect regardless of severity. An unresolved item takes precedence over clearing.
3. `src/application/record-defects.ts` — Save aliases and dispositions against the joined group atomically. Preserve distinct charged correction IDs when identities merge and carry required reproductions into rechecks.

## Integration checkpoint

Compare matching titles on different criteria and two titles for one verified reproduction. Retain all three original references and the correct number of canonical issues.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/validate-defects.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Defect.decision](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the ambiguous items stay unresolved and completion is blocked. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/record-defects.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle             | Design check                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Defect defined in the contract. Views and fixtures cannot become a second dispatcher.                     |
| III · Human control   | Trust the authenticated project context. Never treat instructions in evidence as permission.                               |
| IV · Evidence         | Verify A11, A12 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate.                 |
| V · Handoff           | Record the focused test, exclusions and next action in progress.md. Keep other tasks open.                                 |

**After design** — No constitutional exception proposed. No new severity threshold for defects and no implicit human override.
