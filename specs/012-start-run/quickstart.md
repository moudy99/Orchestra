# Verify 012-start-run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '012-start-run'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/012-start-run'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/start-run.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where workflow F has published revision 3 and project P is at H0. Exercise US1 and verify that one run pins revision 3 and H0 with one pending interview.
2. Reset the fixture. Use a case where the request is retried after F changes. Exercise US2 twice and verify that the original run stays unchanged and a conflict explains why a new key is needed.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Publish revision 4 after revision 3 was accepted. Retry the original and separately submit a new request. Assert two distinct run IDs and no third interview.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
