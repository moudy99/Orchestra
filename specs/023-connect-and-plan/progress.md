# Progress · 023-connect-and-plan

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify, plan and tasks | Mapped W06a, W07a and W07b to A03, A04, A05, A06, A08, A13, A17. Clarified disconnect and retry, change visibility and exact correction coverage in US3, US6 and US9. |
| 2026-12-14 | T011–T018 scope | Baseline 242 tests. [Drafts](../../src/domain/requirements.ts) compare criteria by ID. [Publishing](../../src/application/interview.ts) supersedes the question, withdraws approval and refuses an answered topic. US5 twice: a D1 answer is stale and D2 stays current. US6 shows removed C2 and changed C3. Simulated. |
| 2026-12-14 | T019–T026 plan | [Plan rules](../../src/domain/plan.ts) and [recording](../../src/application/record-plan.ts). US7 orders T1 before T2 with advisory R2 visible. US8 twice keeps the prior plan on a cycle, missing correction, scope expansion or missing dependency. US9 refuses a required advisory or repeated correction and keeps stable order. Paths cannot escape the project. |
| 2026-12-14 | T027–T028 | Spec Kit, lint, architecture, 248 tests, build and both demos passed. |
| 2026-12-14 | PR 34 review | REV-001: the draft owner comes from the run record, and an unknown run is denied. REV-002: plans are compared by field, so key order cannot cause a conflict. REV-003: the data model matches the implemented Draft and Plan. 248 tests passed. |

**Status** — Scope and plan rules done offline. Open: T003–T010 (the T3 connection) wait for 001 to prove a supported interface, so no host wire format was invented. T013 Analyst inputs and requirements.md, T015 visit limits and T023 handoff and plan.md publication wait for live dispatch.

**Predecessors** — 001-t3-integration (require the relevant verified capability for live work), 007-approve-scope, 011-scope-handoffs, 016-control-run, 017-score-reviews, 019-validate-defects, 021-bind-models, 022-own-runs. Keep this log append-only with date, task, files, test result, evidence type, blocker and next action.
