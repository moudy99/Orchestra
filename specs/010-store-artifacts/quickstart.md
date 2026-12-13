# Verify 010-store-artifacts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '010-store-artifacts'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/010-store-artifacts'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/store-artifacts.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Arrange two planning visits both produce plan.md. Exercise US1 and verify that each visit opens its own verified bytes and prior links still work.
2. Reset the fixture. Arrange the store stops after publishing bytes but before linking them. Exercise US2 twice and verify that unlinked bytes cannot count as complete and matching evidence can be linked once.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A06 | Send approved criteria and two findings scored 8 and 5. Interrupt saving the plan. | Only the score-8 issue becomes correction input. Advisory evidence remains discoverable. Incomplete files cannot start implementation. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves neither story.
