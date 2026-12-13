# Implementation plan · Validate specialist reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W02b · A05, A09, A10 · 2026-12-13. **Predecessors** — Independent against the existing v1 baseline. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

A tagged result distinguishes a verified empty list from lost evidence. Loose optional fields would admit a test report as a review.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/contracts/reports.ts` — Use strict discriminated schemas. Parse criteria and unresolved items, tasks and dependencies, commit evidence, findings and rechecks, scored reasons, tester coverage, defect decisions or criterion outcomes according to kind.
2. `src/domain/evidence.ts` — Represent the eight variants as plain values. Reject duplicate business IDs, nonfinite scores and scores outside 0–10, missing required collections and invalid dispositions. Keep empty findings legal.
3. `src/adapters/contracts/report-errors.ts` — Map rejected paths to stable safe diagnostics. Exercise one positive sample and malformed variant per kind, including an unknown version. Keep v1 replay events on their own decoder.

## Integration checkpoint

Exercise all eight kinds against a valid instance, an unknown property, a missing required field and a nonmatching version. Assert field paths and no partial acceptance.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/decode-reports.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Report.kind](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the offending field is identified and zero results from that batch advance. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/contracts/report-errors.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Report defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A05, A09, A10 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Source authentication, final routing and file writes are excluded.
