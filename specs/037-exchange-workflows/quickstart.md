# Verify 037-exchange-workflows

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '037-exchange-workflows'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/037-exchange-workflows'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/exchange-workflows.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a published team includes custom roles, ordered skills and two fallback models. Exercise US1 and verify that the draft retains the graph and asset digests while local provider access needs rebinding.
2. Reset the fixture. Use a case where a package has an unknown version, redirected asset or hidden grant. Exercise US2 twice and verify that the invalid field is identified and no existing workflow changes.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |
| A19 | Create an unreachable node, incomplete join, missing fallback, malformed report mapping, two writers, escaping skill and loop that avoids its counter. | Each error identifies the failing control. A draft can be recovered. The invalid workflow cannot start or replace a working revision. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
