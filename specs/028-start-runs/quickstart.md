# Verify 028-start-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Follow the fixture and live-evidence rules in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '028-start-runs'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/028-start-runs'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/recover-drafts.test.ts tests/register-composer.test.ts tests/capture-request.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Exercise US1, US4 and US7 once each from the precondition in the [contract](contracts/behavior.md) and verify its expected observation.
2. Reset the fixture. Exercise US2, US5 and US8 twice each and verify each refusal with zero unintended effects.
3. Run the US3, US6 and US9 regressions on a fresh fixture and a repeat.
4. Reopen the observations without resending the actions. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A01 | With a clean supported profile, install Orchestra once and open an existing and a new thread. | One labeled action appears beside the normal model controls. The bundled frontend, provider selection, sessions, trust and updater are unchanged. Record any extra step as a deviation. |
| A02 | On a build without a compatible registration contract, attempt activation and launch ordinary T3. | Explain the unsupported capability. No patch, custom frontend switch, global provider replacement or forced channel change occurs. |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |
| A20 | Use keyboard-only navigation, 200% text scaling, narrow width, long labels, reload mid-edit, conflicting saves and Back. | No lost draft, hidden error, trapped focus, inaccessible graph action or silently overwritten revision. Normal chat still sends once when Orchestra is off. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the nine stories.
