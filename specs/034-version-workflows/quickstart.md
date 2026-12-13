# Verify 034-version-workflows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '034-version-workflows'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/034-version-workflows'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/version-workflows.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where the starter contains a Staff role used twice. Exercise US1 and verify that the new revision reflects one model override and layout alone preserves execution identity.
2. Reset the fixture. Use a case where an imported revision has duplicate IDs, an unknown schema or a missing skill. Exercise US2 twice and verify that the prior version remains runnable and the invalid element is identified.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |
| A22 | Archive and rename the source workflow. Reopen an old run and choose rerun. | Old results use the pinned names and instructions. Rerun uses a new ID with preflight and fresh authorization. It cannot mutate the original. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
