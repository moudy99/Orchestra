# Progress · 013-journal-transitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date       | Stage               | Evidence and next action                                                                                                                                                  |
| ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | Specify and clarify | Mapped W04a to A07, A08, A14 in spec.md. Checked story boundaries in checklists/requirements.md. No selected production persistence driver or automatic external effects. |
| 2026-12-13 | Plan                | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md.                                                         |
| 2026-12-13 | Tasks and analysis  | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001.                                                                    |

**Second pass · 2026-12-13** — Clarified commit ordering in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 012-start-run. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T001–T002 | Built on 012-start-run, its predecessor. Rebase onto main after PR 12 merges. Fixtures seed a run at version 4 whose ninth event asks for scope approval.                                                                                                                                                                                                                                                                                                                                                                                                       |
| T003–T005 | `src/application/ports/journal.ts` declares the plain records (state, ordered events, request receipt) and one compare-and-commit operation. Effects stay outside, as intents in the state. `src/application/run.ts` folds events deterministically. `applyTransition` checks the receipt first, then the expected version. It numbers events contiguously from the current sequence, records each event's prior cursor, adds one to the version per commit, and commits state, events and receipt together.                                                    |
| T006–T008 | `tests/support/run-store.ts` adds a journal fake that writes to a draft, can fail before each of the three writes, and swaps only after a final version check. Two workers on version 4 commit once, and the loser gets version-conflict with no event, counter or receipt. A failure at each write point leaves the store identical, and the retry commits once, on two runs. Replaying all events from sequence zero reproduces cursor, counters, question, pending intents and sequence. Receipts are scoped to project and actor and hold no event content. |
| T009–T010 | A reader during an open commit sees sequence 9. After a failure it still sees 9, and after success 11. Sequences stay contiguous with no gap, on a fresh fixture and a repeat.                                                                                                                                                                                                                                                                                                                                                                                  |
| T011–T012 | Spec Kit prerequisites, 113 tests including 7 journal tests, build and both demos passed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Evidence type** — Offline tests with an in-memory journal fake. A07 is covered by request-key replay and conflict. A08 and A14 are covered only for commit atomicity and stale versions, and dispatch and cancellation follow in 014 and 016. Next after merge is 014-claim-assignments.

## PR 13 review 1

| Finding | Resolution                                                                                                                                                                       |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REV-001 | A version conflict checks the request receipt again, so a concurrent retry of the same request returns the committed outcome as a replay. Tested with two identical submissions. |
| REV-002 | The journal fake stores events by project and run. A run with the same id in another project keeps its own events. Tested.                                                       |
| REV-003 | Not changed. `fold` only replays events that `applyTransition` numbered contiguously in one commit. A stored journal with malformed events is outside this spec.                 |

## PR 13 review 2

| Finding | Resolution                                                                                                                                                                                               |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REV-001 | The journal fake stores events under the committed run and refuses events or a receipt for another run. Tested.                                                                                          |
| REV-002 | `applyTransition` checks the run id, request key, digest and every change variant and its fields, and refuses anything else as invalid before writing. Tested with unknown, empty and malformed changes. |
| REV-003 | Not changed. A receipt is written in the same commit as the state and events, so it cannot exist without them.                                                                                           |
