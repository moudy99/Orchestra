# Verify 015-accept-results

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '015-accept-results'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/015-accept-results'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/accept-results.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where an acknowledged attempt returns complete verified evidence. Exercise US1 and verify that one settlement and one legal next intent exist.
2. Reset the fixture. Use a case where a file is missing or cancellation wins while evidence is staged. Exercise US2 twice and verify that no next work opens and staged evidence is recoverable.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Interrupt immediately after the transition commits. Replay with the same evidence and count one receipt, one artifact link and one next intent.

## Parent acceptance cases

| ID  | Scenario                                                                                                                    | Expected end-to-end result                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A05 | Supply wrong schema version, unexpected field, stale head, duplicate ID, omitted required ID and an unknown enum.           | Reject each at the appropriate boundary, preserve a safe explanation and leave the last valid cursor intact.                                             |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement.                  | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member.                          |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
