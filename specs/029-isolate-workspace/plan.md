# Implementation plan · Prepare an isolated writable workspace

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W08a · A14, A15 · 2026-12-13. **Predecessors** — 016-control-run, 025-persist-run-state, 028-write-plans. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

Separate working trees protect the developer’s existing edits. Locking a display path alone misses alternate paths to the same workspace.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

1. `src/adapters/git/inspect.ts` — Resolve top level, common directory, worktree registry, porcelain status and full HEAD by argument vectors with explicit cwd. Reject redirected or ambiguous roots.
2. `src/application/prepare-workspace.ts` — Choose exactly one approved host or local worktree manager. Persist intent and acquire the scoped lease before creation. Verify ownership, branch identity and actual parent before handing over.
3. `src/adapters/git/workspace.ts` — Inspect the registry on lost acknowledgement. Adopt a uniquely matching owned workspace or stop. Recheck before releasing and never delete a dirty or unowned directory.

## Integration checkpoint

Use one generated repository and an alternate path to the same workspace. Verify exclusive ownership and byte-identical dirty user content after rollback.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` from this checkout. The proposed paths are relative to the repository. Keep the public acceptance boundary in `tests/isolate-workspace.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Workspace.leaseToken](data-model.md). Reproduce US2 before wiring the final boundary. Compare before and after evidence and verify that the competing write is refused and existing work is preserved. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/git/workspace.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owner of Workspace defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A14, A15 within this feature’s boundary using US1 and US2. No earlier decision grants a later gate. |
| V · Handoff | Record the focused test, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. Use a generated repository for tests. No push, reset, automatic stash or removal of user work.
