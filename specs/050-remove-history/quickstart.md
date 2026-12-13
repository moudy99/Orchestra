# Verify 050-remove-history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '050-remove-history'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/050-remove-history'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/remove-history.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where an inactive run shares one artifact with an active run. Exercise US1 and verify that only its exclusive owned evidence is removed and the shared artifact still verifies.
2. Reset the fixture. Use a case where a selected run becomes active or a directory is redirected after preview. Exercise US2 twice and verify that cleanup stops before touching protected files and the changed inventory is shown.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |
| A23 | Export a run, preview redaction, delete inactive history and try to delete an active run. | Export can be inspected without provider access. Only selected inactive evidence is deleted. Shared artifacts, user files and active runs survive. |
| A25 | Uninstall with a saved report, pre-existing project, active session and a dirty implementation branch. | Preserve requested reports, sessions, account state, official updates and user Git data. Remove only owned registrations and clean disposable resources. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
