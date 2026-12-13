# Verify 016-control-run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '016-control-run'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/016-control-run'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/control-run.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where two testers are active. Exercise US1 and verify that completed evidence is retained and only missing eligible work resumes.
2. Reset the fixture. Use a case where a writer is still running. Exercise US2 twice and verify that no new work is scheduled and cancellation completes only after effects are reconciled.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Race pause, resume and cancel with the same version. Reopen while stopping and prove no post-barrier dispatch and no premature lease transfer.

## Parent acceptance cases

| ID  | Scenario                                                                                                   | Expected end-to-end result                                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success.      | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed.           |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
