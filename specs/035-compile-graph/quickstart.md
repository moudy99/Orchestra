# Verify 035-compile-graph

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '035-compile-graph'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/035-compile-graph'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/compile-graph.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a graph has approval, a review return with a finite budget and an exact tester join. Exercise US1 and verify that one deterministic route exists for every declared outcome and all successful paths include the required gates.
2. Reset the fixture. Use a case where a return bypasses its counter, an input exists on only one branch or two writers overlap. Exercise US2 twice and verify that publication fails and identifies each affected node, port or edge.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A18 | Duplicate Full Team, rename agents, select different models for both Staff visits, add a repeat, export and reimport. Move nodes without changing edges. | Stable execution digest across layout changes and portable round-trip. Capability changes create a distinct revision. Historical runs remain unchanged. |
| A19 | Create an unreachable node, incomplete join, missing fallback, malformed report mapping, two writers, escaping skill and loop that avoids its counter. | Each error identifies the failing control. A draft can be recovered. The invalid workflow cannot start or replace a working revision. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
