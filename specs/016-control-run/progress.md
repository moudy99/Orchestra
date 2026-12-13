# Progress · 016-control-run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date       | Stage               | Evidence and next action                                                                                                                                                          |
| ---------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | Specify and clarify | Mapped W04c to A08, A14 in spec.md. Checked story boundaries in checklists/requirements.md. No removal of user files, termination of unrelated sessions or forced lease transfer. |
| 2026-12-13 | Plan                | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md.                                                                 |
| 2026-12-13 | Tasks and analysis  | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001.                                                                            |

**Second pass · 2026-12-13** — Clarified stop takes precedence in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 015-accept-results. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T001–T002 | Built on 015-accept-results. Rebase after PRs 11 and 13–15 merge. Fixtures use a versioned barrier store, the 014 operation store and claim, and the 015 settlement check.                                                                                                                                                                                                                                                                      |
| T003–T005 | `src/domain/control.ts` holds the barrier modes and rules. Only the owner can control a run, at the expected version. A reused request id replays or conflicts. Cancel dominates pause and blocks a later resume. Resume is refused while writers are unsettled. `src/application/control.ts` revalidates before resuming, commits the barrier first, then requests stops by key. Only `running` is open, so a claim is refused while stopping. |
| T006–T008 | `reconcileBarrier` in `src/application/recover.ts` rebuilds unsettled keys from the operation store after a restart and completes pausing or cancelling only when none remain. A late success under cancellation is refused by the 015 settlement check, and no new work is claimed. This holds on two runs. The reopened barrier holds identifiers and mode only.                                                                              |
| T009–T010 | Resume and cancel race at the same version in both orders. A retried cancel always ends in cancelling, a later resume is refused, and an uncertain writer stays visible.                                                                                                                                                                                                                                                                        |
| T011–T012 | Spec Kit prerequisites, 153 tests including 6 control tests, build and both demos passed. Allowing pause or resume after cancel fails two tests.                                                                                                                                                                                                                                                                                                |

**Evidence type** — Offline tests with fakes. A08 covers stops before dispatch, late success and uncertain writers. A14 covers pause, resume and cancel ordering. No `resuming` mode is stored, because resume revalidates before committing. Next after merge is 018-join-testers.

## Review · PR 18

| Finding | Resolution |
| --- | --- |
| REV-001 HIGH | After the stop barrier commits, `controlRun` reads the operations again and `reconcile` adds any writer that started after the snapshot before stops are requested. A writer moving to sending afterwards meets the closed barrier in the 014 send check and is released. `reconcile` now rebuilds the exact unsettled set in every stop mode, so recovery does the same. |
| REV-002 MEDIUM | Stop failures are returned as `stopFailed`. `reconcileBarrier` requests stops again for every unsettled key, so a failed stop is retried on recovery. |
| REV-003 MEDIUM | The committing resume records its intents on the barrier as `resumed`. A replay with the same request id returns them. |
| REV-004 LOW | A pause and a cancel at the same version commit exactly one barrier, and the other gets version-conflict. |

Offline tests with fakes, 10 control tests.

**Review round 2** — REV-001 MEDIUM: `settleBarrier` in `src/application/control.ts` re-reads the stored barrier, reconciles it and retries when a concurrent commit wins. `controlRun` and `reconcileBarrier` return only the persisted barrier and request stops for its keys. REV-002 LOW: a replay settles the barrier too, so a replayed cancel requests stops again and reports any that fail. 12 control tests.

**Review round 3** — REV-001 HIGH: `decideControl` refuses a resume from pausing only while the current snapshot still has unsettled writers, so the owner can resume once they settle without a recovery pass. REV-002 LOW kept: a new request matching the current mode is idempotent and is still checked against the expected version first. 13 control tests.
