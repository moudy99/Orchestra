# Progress · 015-accept-results

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date       | Stage               | Evidence and next action                                                                                                                               |
| ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-13 | Specify and clarify | Mapped W04b to A05, A08, A10 in spec.md. Checked story boundaries in checklists/requirements.md. No UI projections or provider-specific wire handling. |
| 2026-12-13 | Plan                | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md.                                      |
| 2026-12-13 | Tasks and analysis  | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001.                                                 |

**Second pass · 2026-12-13** — Clarified receipt after interruption in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 011-scope-handoffs, 014-claim-assignments. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T001–T002 | Rebased on main after PRs 11–14 merged. Fixtures reuse the 009 delivery decoder and a serialized transaction fake that commits a draft only when the work returns.                                                                                                                                                                                                                                                   |
| T003–T005 | `src/application/receive.ts` checks for a recorded settlement, then stages evidence outside any transaction. A staging error becomes missing evidence. `src/domain/settlement.ts` re-evaluates the barrier, run, acknowledged attempt, current head, staged evidence and the route from the trusted cursor. The report never supplies the next cursor.                                                                                                                               |
| T006–T008 | `settleResult` in `src/application/run.ts` classifies through `classifyResult`, then in one transaction settles the operation, records the settlement, links the artifact and appends `settled` and `advanced` events. Missing evidence, a stage failure, a cancellation that wins while staging, a stale head, an unacknowledged attempt and an unrouted cursor quarantine the result with no events or link. Staged evidence stays recoverable. Concurrent duplicates settle once. |
| T009–T010 | An interruption right after the commit, then a replay, yields one settlement, one link and one `advanced` event. A repeat returns the recorded outcome. The same event id with a different body is a conflict.                                                                                                                                                                                                                                                                       |
| T011–T012 | Spec Kit prerequisites, 171 tests including 9 acceptance tests, build and both demos passed. Removing the barrier check fails a test.                                                                                                                                                                                                                                                                                                                                                |

**Evidence type** — Offline tests with fakes. A05 covers one settlement and one next intent for a duplicated result. A08 covers missing evidence and a cancellation race. A10 covers replay after an interruption. Next after merge is 016-control-run.

## PR 16 review 1

| Finding | Resolution |
| --- | --- |
| REV-001 | Only a settled outcome is stored. A quarantine writes nothing, so a redelivery after a staging failure or a lifted barrier settles. Tested for both. |
| REV-002 | A staging failure is reported as `stage-failed`, separate from missing evidence. |
| REV-003 | No quarantine row exists, so there are no placeholder keys or versions. |
| REV-004 | `receiveResult` no longer reads the settlement in a separate transaction. The check inside `settleResult` is the only one. |

## PR 16 review 2

| Finding | Resolution |
| --- | --- |
| REV-001 | `receiveResult` checks for a recorded settlement before staging, so a replay or conflict stages nothing. Tested by counting staged writes. |
| REV-002 | Staged evidence carries the digest of the report it stored. A mismatch with the verified delivery is quarantined as `evidence-mismatch`. Tested, and the test fails without the check. |
| REV-003 | The check after eligibility is now an invariant that throws, not a second quarantine path. |
| REV-004 | A changed body before any settlement is refused as a conflict, with no settlement or events. Tested. |

## PR 16 review 3

| Finding | Resolution |
| --- | --- |
| REV-001 | Staging takes a key built from the source and event ids, and the stage port must be idempotent by that key. The 010 store already returns the existing artifact for identical bytes. Concurrent duplicates write staged evidence once, and the concurrent test asserts it. |

## PR 16 review 4

| Finding | Resolution |
| --- | --- |
| REV-001 | `receiveResult` classifies the delivery against the trusted dispatch before staging. An unattributed, stale or invalid delivery stages nothing. Tested. |
| REV-002 | The settlement records its outcome, and a replay returns it. |
| REV-003 | A reopened settlement is compared with the original on subject and outcome, and the stored record holds no report content. Tested. |
| REV-004 | The stage key is the JSON encoding of the source and event ids, so distinct pairs cannot collide. |

## PR 16 review 5

| Finding | Resolution |
| --- | --- |
| REV-001 | The contract now says `expectedVersion` is read from trusted run state and recorded, not supplied by the caller. |
| REV-002 | The settle transaction re-checks attribution on purpose, because the dispatch can change between transactions. `classifyResult` records a disposition only for a new delivery, so the second pass writes nothing. The fixture now fails if any disposition is recorded twice, and every test passes. |
| REV-003 | Not changed. A stage failure is reported as `stage-failed` without the raw error, so no private path reaches the record. |
| REV-004 | The default stage fake already computes the report digest from the report content with the same canonical hash as the delivery decoder. Every settled test exercises that agreement. |

## PR 16 review 6

| Finding | Resolution |
| --- | --- |
| REV-001 | The settlement record, its outcomes, the attribution rule and replay now live in `src/domain/settlement.ts`. The application only adds the transaction and `classifyResult`. |
| REV-002 | 016 exists on its pushed branch. The handoff entry now says to rebuild it on main, as the current state table describes. |
