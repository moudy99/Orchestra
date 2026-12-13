# Verify 055-uninstall-windows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '055-uninstall-windows'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/055-uninstall-windows'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/uninstall-windows.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a profile has an active session, a dirty worktree and saved reports. Exercise US1 and verify that the control is gone and my T3 session, reports, worktree and updater survive.
2. Reset the fixture. Use a case where a writer is unsettled or an owned location now points elsewhere. Exercise US2 twice and verify that it stops safely, leaves unknown data intact and identifies the remaining item.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Repeat uninstall with the keep-data choice, an external directory link and a dirty project. Compare the original file inventory and owned registration count.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A23 | Export a run, preview redaction, delete inactive history and try to delete an active run. | Export can be inspected without provider access. Only selected inactive evidence is deleted. Shared artifacts, user files and active runs survive. |
| A25 | Uninstall with a saved report, pre-existing project, active session and a dirty implementation branch. | Preserve requested reports, sessions, account state, official updates and user Git data. Remove only owned registrations and clean disposable resources. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
