# Progress · 021-bind-models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify, plan and tasks | Mapped W05c, W06a and W06b to A03, A12, A13, A14, A17. Clarified a precise boundary, step isolation and exhausted alternatives in US3, US6 and US9. |

**Scope** — Offline evidence only. No live provider or desktop acceptance.

**Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 011-scope-handoffs, 012-start-run, 014-claim-assignments, 016-control-run, 020-bound-corrections. Keep this log append-only with date, task, files, test result, evidence type, blocker and next action.

2026-12-14 · T001–T010. Current main and prerequisites checked. Spec 001 live access remains unverified. Clean install, 214 baseline tests and demo passed. Four offline budget tests passed after adding the missing admission and recovery boundaries. Next T011.

2026-12-14 · T011–T018. Added inventory decoding, permission intersection and preflight against a supplied approved role revision. Six focused tests passed, including Staff isolation and blocked capabilities. Next T019.

2026-12-14 · T019–T026. Extended claim, send and recovery with ordered fallback, scoped grants and an atomic work reservation. All 12 focused tests passed. Next T027.

2026-12-14 · T027–T028. Node 24.19, Spec Kit prerequisites, lint, architecture checks, 226 tests, build and source/compiled demos passed. Scope and rollback reviewed. Offline only. Next review this branch, then 022 T001.

[Focused tests](../../tests/bind-models.test.ts) use the starter limits and synthetic grants.

| Case | Observed |
| --- | --- |
| A03 | C received the same input digest on a fresh attempt. No live thread or UI tested. |
| A12 | Visit 100 admitted, 101 blocked. The interval union excludes waits and both clock boundaries block at equality. |
| A13 | Only one retry won. Duplicate and denied models received nothing. |
| A14 | Lost reservations blocked sends. Missing and stale lookup evidence held recovery. |
| A17 | Unsupported skills, options and permissions refused. Synthetic private text absent from diagnostics. |

The owner closes activity for human waits. After restart, reconcile open intervals before supplying live work. Persistent storage is deferred to 022. Live enforcement still needs 001.

2026-12-14 · PR 29. Reproduced REV-001 with two failing tests. Routed stores now close the matching interval atomically with confirmed completion, refusal or unsent release, including recovery. Acknowledgement and uncertain delivery keep it open. REV-002 routes authorized retries through the same guarded transition as other claims.
All 14 focused and 228 total tests, lint, build and both demos passed offline. Next check the published review.
