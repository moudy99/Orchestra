# Progress · 007-approve-scope

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W02a to A04, A05, A07 in spec.md. Checked story boundaries in checklists/requirements.md. Actual Planner dispatch, persistent storage and T3 authentication are separate features. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified revision feedback in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — Independent against the existing v1 baseline. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Files and evidence | Result |
| --- | --- | --- |
| T001–T003 | Reviewed the constitution and independent baseline. The v1 demo entered confirmation and planning. tests/approve-scope.test.ts first failed because the public answer module did not exist. | Baseline reproduced. |
| T004–T005 | src/adapters/contracts/answer.ts, src/domain/approval.ts and src/answer.ts | Strict command decoding, owner checks, exact subject and normalized request identity. |
| T006–T008 | src/application/answer.ts and tests/support/answer-store.ts | Rejected stale and forged answers, verified replay after reopening a snapshot, isolated actor-scoped receipts, and rejected changed payloads. |
| T009–T010 | tests/approve-scope.test.ts | Both competing submission orders, blank feedback, one revision intent and rollback after reservation passed. |
| T011 | Spec Kit prerequisites, npm run check, npm run demo, npm run build and node dist/scripts/demo.js | All 49 tests passed, including seven focused tests for A04, A05 and A07. Both demos completed with one review fix and one QA fix. |
| T012 | docs/HANDOFF.md, docs/SCOPE_APPROVAL.md and specs/README.md | Prepared the single-feature PR. After merge continue 008. |

Evidence is offline. The transaction fake models serial execution. Real host authentication, concurrent database transactions, restart durability and model dispatch remain unverified.
