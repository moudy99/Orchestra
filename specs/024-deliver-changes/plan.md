# Implementation plan · Isolate, verify and review a change

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Research](research.md) · [Data](data-model.md) · [Contract](contracts/behavior.md) · [Validation](quickstart.md)

## Summary and dependencies

W08a–W09a · A08, A09, A12, A13, A14, A15 · 2026-12-14. **Predecessors** — 014-claim-assignments, 016-control-run, 017-score-reviews, 020-bound-corrections, 021-bind-models, 022-own-runs, 023-connect-and-plan. Verify their behavior on current main before implementation. Rebase this branch onto current main and retain all merged register entries. Do not merge dependent work on a fake prerequisite.

See [decisions](research.md) for why the workspace, commit and review each need their own boundary.

## Technical context

Use strict TypeScript with erasable syntax, explicit .ts imports and Node 24.12+ for the core and test harness. Decode unknown data in adapters. Keep SDKs, Zod, clocks, files and Git outside domain decisions. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

Use [the architecture](../../docs/ARCHITECTURE.md) and [the constitution](../../.specify/memory/constitution.md). Paths are proposed implementation targets. Extend existing owners after rebase. Add no empty infrastructure. Use one owner for each durable change and pass small function dependencies into use cases.

## Build order and boundary decisions

The workspace (US1–US3) comes first, the commit (US4–US6) writes inside it and review (US7–US9) consumes the verified commit.

1. `src/adapters/git/inspect.ts` — Resolve top level, common directory, worktree registry, porcelain status and full HEAD by argument vectors with explicit cwd. Reject redirected or ambiguous roots.
2. `src/application/prepare-workspace.ts` — Choose exactly one approved host or local worktree manager. Persist intent and acquire the scoped lease before creation. Verify ownership, branch identity and actual parent before handing over.
3. `src/adapters/git/workspace.ts` — Inspect the registry on lost acknowledgement. Adopt a uniquely matching owned workspace or stop. Recheck before releasing and never delete a dirty or unowned directory.
4. `src/domain/change.ts` — Compare permitted paths, staged modes, unexpected deletions, proposed tree and actual check evidence. Require a changed tree. Reject secret-bearing files and unapproved tools.
5. `src/adapters/git/commit.ts` — Record the operation key and expected tree before executing the single authorized local commit. Preserve hook policy. Inspect actual parent, tree and diff independently after success.
6. `src/application/reconcile-write.ts` — Recheck lease and barrier before sending. On reconnect adopt only matching operation, parent and tree evidence. Pause ambiguous writes. Link implementation.md and invalidate every old clearance.
7. `src/domain/review-round.ts` — Check cumulative diff baseline and latest parent. Preserve occurrence IDs, explicit empty review and reproduction outcomes. Reject a silent disappearance or foreign-head recheck.
8. `src/application/review-revision.ts` — Give Reviewer read-only context. Hand every finding to Staff. Route accepted batches through the correction ledger, new plan, implementation and fresh review. Allow only verified clear heads into testing.
9. `tests/support/review-route.ts` — Simulate a renamed unresolved finding, an exhausted limit and a quota fallback. Compare correction count, required IDs, model attribution and next cursor before and after replay.

## Integration checkpoint

Run the US3, US6 and US9 regressions from the [contract](contracts/behavior.md) on one generated repository.

For the detailed local design run `git show docs/orchestra-product-plan:docs/implementation/storage.md` (workspace and commit) and `git show docs/orchestra-product-plan:docs/implementation/engine.md` (review) from this checkout. Keep the public acceptance boundaries in `tests/isolate-workspace.test.ts`, `tests/verify-commit.test.ts` and `tests/review-revisions.test.ts`.

## Failure and recovery

Protect the identity and constraints in [Workspace.leaseToken, WriteIntent.parentSha and ReviewRound.rechecks](data-model.md). Reproduce US2, US5 and US8 before wiring each final boundary. Compare before and after evidence for each refusal. Keep unexpected exceptions distinct from expected refusal. Surface a safe reason without printing raw model output or secrets.

**Rollback** — Isolate changes at `src/adapters/git/workspace.ts`, `src/application/reconcile-write.ts` and `tests/support/review-route.ts`. Preserve previous accepted evidence and the existing v1 entrypoint. If a new persisted format is required, version it, test a prior snapshot and recovery from an interrupted migration, and refuse unsupported versions before mutation.

## Constitution review

| Principle | Design check |
| --- | --- |
| I · Host preservation | Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. |
| II · Single authority | Use the owners of Workspace, WriteIntent and ReviewRound defined in the contract. Views and fixtures cannot become a second dispatcher. |
| III · Human control | Trust the authenticated project context. Never treat instructions in evidence as permission. |
| IV · Evidence | Verify A08, A09, A12, A13, A14, A15 within this feature’s boundary using US1, US2, US4, US5, US7 and US8. No earlier decision grants a later gate. |
| V · Handoff | Record the focused tests, exclusions and next action in progress.md. Keep other tasks open. |

**After design** — No constitutional exception proposed. The exclusions in the [spec](spec.md) apply.
