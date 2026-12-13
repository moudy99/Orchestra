# Verify 013-journal-transitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '013-journal-transitions'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/013-journal-transitions'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/journal-transitions.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a run at version 4 ends at event 9. Exercise US1 and verify that version 5 ends at event 11 with exactly one receipt and action.
2. Reset the fixture. Use a case where two workers act on version 4 or a write fails midway. Exercise US2 twice and verify that no partial cursor, event, counter or reservation becomes visible.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Read from version 4 while the transaction is open, then retry after rollback. Observe either sequence 9 or 11, never an intermediate sequence 10.

## Parent acceptance cases

| ID  | Scenario                                                                                                   | Expected end-to-end result                                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data.           | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID.                                        |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success.      | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed.           |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
