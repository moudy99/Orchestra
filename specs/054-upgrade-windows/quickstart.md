# Verify 054-upgrade-windows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '054-upgrade-windows'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/054-upgrade-windows'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/upgrade-windows.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where an installed user has saved evidence and the host still supports registration. Exercise US1 and verify that one contribution remains and every retained report opens with its original digest.
2. Reset the fixture. Use a case where T3 changes incompatibly or migration stops halfway. Exercise US2 twice and verify that new work is suspended and recoverable data and ordinary chat are preserved.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Write one valid post-upgrade record, fail verification and compare the retained data with the old snapshot. Require forward repair before new work.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A02 | On a build without a compatible registration contract, attempt activation and launch ordinary T3. | Explain the unsupported capability. No patch, custom frontend switch, global provider replacement or forced channel change occurs. |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A24 | Install twice, independently update T3, interrupt an Orchestra migration and roll back. | One registration, intact ordinary chat, no downgraded host, recoverable last compatible data and a clear compatibility verdict. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
