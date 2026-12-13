# Verify 042-capture-request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '042-capture-request'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/042-capture-request'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/capture-request.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where Orchestra is ready with approved inputs. Exercise US1 and verify that one run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance.
2. Reset the fixture. Use a case where a model is unavailable or the user switches threads during preflight. Exercise US2 twice and verify that no work starts against the wrong project and unsent edits remain recoverable.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Exercise IME composition, Shift+Enter and a repeated Enter. Assert no extra submission, and that edits made while waiting for acceptance survive.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A01 | With a clean supported profile, install Orchestra once and open an existing and a new thread. | One labeled action appears beside the normal model controls. The bundled frontend, provider selection, sessions, trust and updater are unchanged. Record any extra step as a deviation. |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A20 | Use keyboard-only navigation, 200% text scaling, narrow width, long labels, reload mid-edit, conflicting saves and Back. | No lost draft, hidden error, trapped focus, inaccessible graph action or silently overwritten revision. Normal chat still sends once when Orchestra is off. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
