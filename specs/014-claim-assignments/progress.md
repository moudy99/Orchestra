# Progress · 014-claim-assignments

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Analysis](analysis.md)

| Date | Stage | Evidence and next action |
| --- | --- | --- |
| 2026-12-13 | Specify and clarify | Mapped W04b to A03, A08 in spec.md. Checked story boundaries in checklists/requirements.md. No real T3 dispatch or assumption that transport failure means nothing happened. |
| 2026-12-13 | Plan | Compared the design to the constitution. See research.md, data-model.md, contracts/behavior.md and quickstart.md. |
| 2026-12-13 | Tasks and analysis | Linked requirements and field constraints to tasks in analysis.md. Implementation pending. Start T001. |

**Second pass · 2026-12-13** — Clarified expired ownership in US3, FR-005 and T009–T010. Acceptance remains unverified until implementation.

**Predecessors** — 009-correlate-results, 013-journal-transitions. Keep this log append-only. Record date, task, behavior, files, test result, evidence type, blocker and next action.

## Implementation · 2026-12-13

| Tasks | Evidence |
| --- | --- |
| T001–T002 | Built on 013-journal-transitions, which is on 012. 009 is on main. Rebase after PRs 12 and 13 merge. Fixtures use a compare-and-set operation store and a dispatcher that counts calls. |
| T003–T005 | `src/application/ports/dispatch.ts` declares the operation record, the accepted, result, rejected and uncertain outcomes, lookup by effect key and compare-and-set. `src/application/dispatch.ts` enforces forward-only statuses. A claim conditionally moves pending to claimed with a token, attempt and lease after checking the barrier and grant. A send checks the token, barrier and grant again, records sending, dispatches outside the transaction with the operation key as a stable effect key, and stores the external reference or uncertainty. |
| T006–T008 | `src/application/recover.ts` keeps an unexpired claim and releases an expired one, which was never sent. Sent or uncertain work is looked up by its key: a known result is adopted, not-found is released, and an unknown outcome stays uncertain and paused. A thrown transport error is uncertain. The takeover never resends, and a second claim is refused, on two runs. Reopened operations show status, attempt and external reference only, scoped to the project. |
| T009–T010 | After an expired claim is released and replaced, the first worker's token is superseded before and after the replacement sends. The superseded token makes zero requests and the replacement exactly one, on a fresh fixture and a repeat. |
| T011–T012 | Spec Kit prerequisites, 124 tests including 9 claim tests at the first push, build and both demos passed. |

**Evidence type** — Offline tests with fakes. A08 covers a stop before dispatch, an uncertain delivery and adoption of a proven result. A03 covers attempt identity and the external reference only. Accepting results follows in 015. Next after merge is 015-accept-results.

## PR 14 review 1

| Finding | Resolution |
| --- | --- |
| REV-001 | A send also checks the lease. A worker whose lease expired is refused as superseded, even before recovery runs. Tested. |
| REV-002 | Recovery from an interrupted send is tested for not-found, a known result and an unknown outcome. It releases, adopts or stays paused, with zero resends. |

## PR 14 review 2

| Finding | Resolution |
| --- | --- |
| REV-001 | Recovery holds any claimed, sending or uncertain operation until its lease expires, so it cannot race a worker still inside the send. Tested for sending and uncertain. |
| REV-002 | An uncertain operation the provider cannot find stays paused instead of returning to pending. Only an expired sending operation that the provider cannot find is released. Tested with zero resends. |
| REV-003 | Covered by the REV-001 test, which uses a valid lease. |

## PR 14 review 3

| Finding | Resolution |
| --- | --- |
| REV-001 | An expired sending operation the provider cannot find is released with a single write, so a crash cannot strand it as uncertain. Tested by counting writes. |
| REV-002 | The status table no longer lets uncertain work return to pending. Tested. |
| REV-003 | A missing lease expiry is treated as expired by `send` and `recover`. Tested. |
| REV-004 | The suite now has 14 claim tests. The 124-test figure refers to the first push. |

## PR 14 review 4

| Finding | Resolution |
| --- | --- |
| REV-001 | A dispatcher can report `unsent` when it fails before submitting. That work returns to pending in one write. A thrown error stays uncertain, because a transport failure does not prove nothing was sent. Tested. |
| REV-002 | Every resend uses the operation key as its effect key, so the provider can deduplicate. A lease that expires during dispatch is tested end to end: the late original loses its write, and the replacement sends under the same key. |
| REV-003 | A release keeps each prior attempt's id and status in `priorAttempts`. Tested. |
| REV-004 | `move` refuses a change of project or operation key. Tested. |
| REV-005 | A rejected lookup settles without resending. Tested. |

## PR 14 review 5

| Finding | Resolution |
| --- | --- |
| REV-001 | The reopened operation is checked against the exact permitted field list. A provider reply carrying a token and unrelated text stores neither. |

## PR 14 review 6

| Finding | Resolution |
| --- | --- |
| REV-001 | After recording sending, `send` checks the barrier and grant again. If either changed, it releases the work to pending without dispatching. Tested for both guards. |
| REV-002 | Not changed. A dispatcher exception is treated as uncertain because the spec forbids assuming a failed call sent nothing. |
| REV-003 | Not changed. Each release needs a new claim and lease, so the attempt list grows only with real retries. |
| REV-004 | Final count: 18 claim tests in a suite of 159, measured at review 6. |

## PR 14 review 7

| Finding | Resolution |
| --- | --- |
| REV-001 | The uncertain case is reopened after paused recovery. Status, attempt and key match the original record, there is one request, and it is project scoped. The suite now has 19 claim tests. |

## PR 14 review 8

| Finding | Resolution |
| --- | --- |
| REV-001 | A lookup that throws is treated as an unknown outcome. Expired sending work becomes uncertain and pauses, and nothing is resent. Tested. The suite has 20 claim tests. |
| REV-002 | The data model now names release to pending as the only backward step, allowed from claimed and from sending proven unsent. |

## PR 14 review 9

| Finding | Resolution |
| --- | --- |
| REV-001 | Conditional writes also match the attempt id, so a stale writer reusing a claim token cannot overwrite a newer attempt. Tested. The suite has 21 claim tests. |
