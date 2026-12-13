# Verify 053-install-windows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '053-install-windows'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/053-install-windows'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/install-windows.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a supported clean Windows profile has existing chat history. Exercise US1 and verify that one action appears, the original chat works and my sessions and updater stay intact.
2. Reset the fixture. Use a case where signature validation fails or the connected host pairing is unsupported. Exercise US2 twice and verify that no registration or T3 file changes occur and a compatibility report explains the stop.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A01 | With a clean supported profile, install Orchestra once and open an existing and a new thread. | One labeled action appears beside the normal model controls. The bundled frontend, provider selection, sessions, trust and updater are unchanged. Record any extra step as a deviation. |
| A02 | On a build without a compatible registration contract, attempt activation and launch ordinary T3. | Explain the unsupported capability. No patch, custom frontend switch, global provider replacement or forced channel change occurs. |
| A24 | Install twice, independently update T3, interrupt an Orchestra migration and roll back. | One registration, intact ordinary chat, no downgraded host, recoverable last compatible data and a clear compatibility verdict. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
