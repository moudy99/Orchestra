# Progress · 017-score-reviews

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W05a to A06, A09 in spec.md. Checked story boundaries in checklists/requirements.md. Charging budgets and starting testers belong to later work. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified scoring boundaries in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 008-decode-reports, 013-journal-transitions. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Evidence |
| --- | --- |
| T001–T002 | Built on 013-journal-transitions, its predecessor. 008 is on main. Rebase after PRs 12 and 13 merge. The baseline simulator still completes both loops. |
| T003–T005 | `src/adapters/contracts/scores.ts` requires, for each ID, a finite score from 0 to 10, a non-blank reason and evidence, and keeps repeated IDs so the domain can name them. `src/domain/decisions.ts` now exports `coverage`, which reports missing, duplicate and unexpected IDs by removing each received ID from the expected set once. The existing simulator check uses it unchanged. `routeScores` refuses an absent review, another head or incomplete coverage, and splits findings in review order with a strict comparison above the team threshold of 5. |
| T006–T008 | `src/application/record-scores.ts` records every decision together with the review's report digest, then proposes a correction batch, a clear outcome or a pause. A missing, repeated, unexpected or stale score pauses with the gap named and records nothing, on two runs. A second evaluation of the same review is refused and the first is kept. Records are scoped to project and run. |
| T009–T010 | 0 and 5 are advisory, 5.0000001 and 10 are required, and -1, 11, NaN, Infinity, a string and null are rejected, with no rounding. Blank reasons are rejected. An explicitly empty review clears, and an absent review pauses. Each check runs on a fresh fixture and a repeat. |
| T011–T012 | Spec Kit prerequisites, 122 tests including 7 scoring tests, build and both demos passed. A mutation that changed the comparison to greater-or-equal failed the tests. |

**Evidence type** — Offline tests. A06 and A09 are covered for routing. The correction plan and the transition owner follow in 020. Next after merge is 018-join-testers.

## PR 15 review 1

| Finding | Resolution |
| --- | --- |
| REV-001 | Unvalidated NaN, -1, 11 and infinite scores passed straight to `recordScores` pause as out-of-range and record nothing. Tested. |
| REV-002 | `recordScores` checks for an absent review before routing, so the later check is gone. |
