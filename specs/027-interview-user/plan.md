# Implementation plan · Clarify requirements across drafts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W07a · A04, A05 · 2026-12-13. **Predecessors** — 007-approve-scope, 011-scope-handoffs, 016-control-run, 022-bind-roles. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Explicit deltas let the owner see scope changes. A free-text acknowledgment cannot identify which revision was accepted.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/domain/requirements.ts` — Distinguish answered items, unresolved decisions and explicit assumptions. Compare criteria by stable ID and produce added, changed and removed sets. Keep questions for the user separate from agent reports.
2. `src/application/interview.ts` — Provide the Analyst with the original request, allowed context and prior answers. Persist requirements.md per visit. Atomically supersede the previous question when the new draft is linked.
3. `src/application/answer.ts` — Route approve and revise through the trusted decision. Reject a stale digest, blank feedback or unresolved scope. Recover the same question after reopening and apply visit limits to repeated interviews.

## Integration checkpoint

Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/engine.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/interview-user.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Draft.criteria](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that D2 remains current and no approval or planning action is accepted. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/application/answer.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Draft defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A04, A05 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. No editing the codebase and no plan generation before approval.
