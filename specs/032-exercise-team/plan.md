# Implementation plan · Run the Full Team correction journey

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W09b · A10, A11, A12, A14, A15 · 2026-12-13. **Predecessors** — 018-join-testers, 019-validate-defects, 026-connect-t3-agents, 031-review-revisions. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Reusing the same correction path prevents a tester-discovered bug from skipping independent review. Isolated test work avoids interference between testers.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/application/test-revision.ts` — Reserve distinct isolated test assignments. Share only immutable reviewed inputs. Fan out within capacity, join all required reports, then request one independent Staff adjudication.
2. `src/application/full-team.ts` — Compose existing use cases through one journal. Route valid defects back through the same Planner, Implementer and Reviewer path. Reopen coverage on each new head and preserve advisory decisions.
3. `tests/support/rename-journey.ts` — Drive H0 to H3 with one review fix and one QA fix. Repeat with one tester, lost acknowledgement, out-of-order results and restart. Assert three commits, two charged rounds and one finalization request.

## Integration checkpoint

Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/exercise-team.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Journey.groupIds](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that no terminal success appears and the unresolved evidence is named. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `tests/support/rename-journey.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Journey defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A10, A11, A12, A14, A15 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Fixture integration first. A live pilot and final evidence export are separate.
