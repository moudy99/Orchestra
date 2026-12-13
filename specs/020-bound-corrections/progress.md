# Progress · 020-bound-corrections

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date       | Stage               | Evidence and next action                                                                                                                                                                                       |
| ---------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | Specify and clarify | Mapped W05c to A09, A11, A12 in spec.md. Checked story boundaries in checklists/requirements.md. Elapsed-time and step accounting use a separate decision. Product budgets do not apply to GitHub review jobs. |
| 2026-12-13 | Plan                | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md.                                                                                              |
| 2026-12-13 | Tasks and analysis  | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001.                                                                                                         |

**Second pass · 2026-12-13** — Clarified shared exhaustion in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 016-control-run, 017-score-reviews, 019-validate-defects. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T001–T002 | Rebuilt on main after 016, 017 and 019 merged. Limits come from the Full Team template: 3 review, 3 QA, 5 combined and 2 per issue.                                                                                                                                                                                                                                                                                                                         |
| T003–T005 | `src/domain/progress.ts` derives every counter from the recorded rounds. It checks the category, combined and per-issue limits before charging anything and names the limit, its use and the issue that ran out. A repeated round id replays, or conflicts if its batch differs. `requestCorrection` in `src/application/request-correction.ts` resolves aliases to canonical ids, holds on unresolved or unverified progress, and records one round with one Planner intent in a single transaction. |
| T006–T008 | `tests/support/correction-history.ts` serializes transactions and can restart after a commit. A defect charged in round 1 returns under an alias after a restart. Its third attempt pauses with the history, and no round or intent is written, on two runs. Review 3/4, QA 3/4, total 5/6 and per-issue 2/3 each pause at the boundary with no partial charge. The pause holds the round id, the limit and the history only, scoped to the project.                                                  |
| T009–T010 | Three review rounds and two QA rounds refuse another QA round on the combined limit even though QA has room. Every counter is the same before and after, on two runs.                                                                                                                                                                                                                                                                                                                                 |
| T011–T012 | Spec Kit prerequisites, 182 tests including 6 correction tests, build and both demos passed. Removing the combined limit fails two tests.                                                                                                                                                                                                                                                                                                                                                             |

**Evidence type** — Offline tests with fakes. A09 covers shared exhaustion. A11 covers aliases from 019. A12 covers one charge per round. Elapsed time and step limits stay separate. Next is the spec after 020 in the register.

## Review · PR 22

REV-001 MEDIUM: the request no longer carries a `verified` flag. `requestCorrection` asks the store through `tx.verified(projectId, runId, sourceGate, head)` whether a verified gate decision exists for that head, and holds the request otherwise. REV-002 LOW not changed: the suite has 6 top-level tests, as recorded.

Round 2: REV-001 MEDIUM: a request that is unverified or has unresolved ids first looks up its round id. A committed round replays its recorded counts when gate and head match, and otherwise conflicts. REV-002 LOW: `correction` finds the round by id and throws when it is absent. REV-003 LOW: canonical ids are narrowed with a type guard instead of a cast. 7 correction tests.

Round 3: REV-001 MEDIUM: a held request reusing a committed round id replays only when `sameRound` matches gate, head and ids. All ids must match when every id resolves. With unresolved ids, every resolvable id must already be in the round. Anything else conflicts.

Round 4: REV-001 MEDIUM: an exhausted round looks up its recorded pause through `tx.paused` and returns it, so a redelivered refusal writes nothing new. 9 correction tests.

Round 5: REV-001 MEDIUM: a pause records the refused round. A repeat returns it only when `sameRound` matches gate, head and ids, and conflicts otherwise.
