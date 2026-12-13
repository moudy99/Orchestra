# Verify 032-exercise-team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '032-exercise-team'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/032-exercise-team'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/exercise-team.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where H2 passed review and three testers are required. Exercise US1 and verify that one correction produces H3, fresh review and three new reports at H3 before finalization.
2. Reset the fixture. Use a case where one tester is missing, an old H2 result arrives or Staff remains uncertain. Exercise US2 twice and verify that no terminal success appears and the unresolved evidence is named.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member. |
| A11 | Two testers report the same symptom and one unrelated defect. Staff confirms one, rejects one and leaves one ambiguous. | Preserve aliases, require evidence for every disposition and pause on ambiguity. All valid bugs return to planning and force review and fresh tests on the next head. |
| A12 | Exercise review rounds 3/4, QA rounds 3/4, total rounds 5/6, attempts per issue 2/3 and visits 100/101. Restart between visits. | The first value is allowed when other budgets permit. The second pauses before more work. A renamed unresolved issue retains its history. Test 30/240 minute boundaries separately. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A15 | Use a dirty repository, unrelated changes, overlapping writers, failed hooks and a new external commit. | Never discard user data. Reject unexpected staged changes or parent. Report exact blocker. No remote push, reset or force update. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
