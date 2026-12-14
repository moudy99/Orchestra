# Verify 025-complete-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

After the prerequisites merge, follow the fixture and live evidence rules in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '025-complete-runs'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/025-complete-runs'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/exercise-team.test.ts tests/finalize-run.test.ts tests/project-run-events.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. For each of US1, US4 and US7, start with the precondition in the [contract](contracts/behavior.md) and verify its expected observation.
2. Reset the fixture. Exercise US2, US5 and US8 twice each and verify their protected outcomes.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.
4. Run the US3, US6 and US9 checks from the contract.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member. |
| A11 | Two testers report the same symptom and one unrelated defect. Staff confirms one, rejects one and leaves one ambiguous. | Preserve aliases, require evidence for every disposition and pause on ambiguity. All valid bugs return to planning and force review and fresh tests on the next head. |
| A12 | Exercise review rounds 3/4, QA rounds 3/4, total rounds 5/6, attempts per issue 2/3 and visits 100/101. Restart between visits. | The first value is allowed when other budgets permit. The second pauses before more work. A renamed unresolved issue retains its history. Test 30/240 minute boundaries separately. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A15 | Use a dirty repository, unrelated changes, overlapping writers, failed hooks and a new external commit. | Never discard user data. Reject unexpected staged changes or parent. Report exact blocker. No remote push, reset or force update. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the nine stories.
