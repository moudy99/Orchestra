# Verify 025-persist-run-state

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '025-persist-run-state'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/025-persist-run-state'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/persist-run-state.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a run has an open question, pending effect and linked artifact. Exercise US1 and verify that restart restores the same receipt, cursor, counters and exactly one intent.
2. Reset the fixture. Use a case where a migration is interrupted or an unsupported newer schema is discovered. Exercise US2 twice and verify that writes stop and the last verified state remains recoverable.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Restore an older supported snapshot, migrate twice and compare receipts. Reopen a newer unsupported version read-only and compare the original bytes.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
