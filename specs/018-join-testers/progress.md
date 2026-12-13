# Progress · 018-join-testers

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date       | Stage               | Evidence and next action                                                                                                                                    |
| ---------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | Specify and clarify | Mapped W05b to A10, A14 in spec.md. Checked story boundaries in checklists/requirements.md. Defect evaluation and live test environment setup are separate. |
| 2026-12-13 | Plan                | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md.                                           |
| 2026-12-13 | Tasks and analysis  | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001.                                                      |

**Second pass · 2026-12-13** — Clarified selective retry in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 015-accept-results, 017-score-reviews. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T001–T002 | Rebuilt on main after 015, 016 and 017 merged. Fixtures seed one group of Functional, UI and Regression on H2.                                                                                                                                                                                                                                                                        |
| T003–T005 | `src/domain/test-group.ts` freezes the required slots and their attempts at split time. Status comes from set equality with the accepted reports. Results are blocked, bugs or passed, in that order of precedence. `joinTests` in `src/application/join-tests.ts` accepts only the active attempt on the reviewed head, saves one report per slot and reserves the join key and one validation intent in the same transaction when no slot remains. |
| T006–T008 | `tests/support/test-group.ts` serializes transactions and can restart after a commit. A UI reply for H1 or a cancelled UI slot leaves UI outstanding, and the two successes stay, on two runs. Every completion order joins once, as do two racing last reports, a single-tester group and a restart before notification. Reopened reports hold ids, digest and outcome only, scoped to the project.                                                 |
| T009–T010 | A failed or missing slot is retried with a fresh attempt. A completed slot cannot be retried or replaced. The late old reply is refused as stale. The new one joins, siblings are unchanged and one validation intent exists, on two runs.                                                                                                                                                                                                           |
| T011–T012 | Spec Kit prerequisites, 170 tests including 10 join tests, build and both demos passed. Removing the active-attempt check fails a test.                                                                                                                                                                                                                                                                                                              |

**Evidence type** — Offline tests with fakes. A10 covers duplicates, restarts and one join. A14 covers cancellation and selective retry. Next after merge is 019-validate-defects.

## Review · PR 19

REV-001 MEDIUM: `retrySlot` refuses a cancelled slot with `cancelled` and keeps the flag, so a retry cannot reopen a cancelled assignment or complete the join. The US2 test now retries the cancelled UI slot and delivers the new attempt, and both are refused. REV-002 LOW: the test store reads and clears the crash flag when each transaction starts, so only that transaction can crash. 10 join tests.

Round 2: a cancelled slot is reopened only by an explicit `reopen` retry with a fresh attempt, which keeps the accepted siblings and lets the join complete. A plain retry is still refused. The base note above now says the branch was rebuilt on main.
