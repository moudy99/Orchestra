# Verify 040-recover-drafts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '040-recover-drafts'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/040-recover-drafts'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/recover-drafts.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a save for edit 7 is in flight. Exercise US1 and verify that edit 8 remains dirty and can be restored or discarded explicitly.
2. Reset the fixture. Use a case where a second window published a new parent while I was editing. Exercise US2 twice and verify that a comparison preserves both versions and offers reapplication or a separate copy.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |
| A20 | Use keyboard-only navigation, 200% text scaling, narrow width, long labels, reload mid-edit, conflicting saves and Back. | No lost draft, hidden error, trapped focus, inaccessible graph action or silently overwritten revision. Normal chat still sends once when Orchestra is off. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
