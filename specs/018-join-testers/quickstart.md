# Verify 018-join-testers

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '018-join-testers'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/018-join-testers'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/join-testers.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where Functional, UI and Regression are required on H2. Exercise US1 and verify that three unique reports produce one validation request after UI finishes.
2. Reset the fixture. Use a case where UI replies for H1 or its assignment is cancelled. Exercise US2 twice and verify that the join names UI as outstanding and neither existing success is discarded.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Finish two slots, replace the third attempt and deliver old then new completions. Compare preserved sibling hashes and exactly one validation intent.

## Parent acceptance cases

| ID  | Scenario                                                                                                                    | Expected end-to-end result                                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member.                |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success.                       | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
