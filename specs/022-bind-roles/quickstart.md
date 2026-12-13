# Verify 022-bind-roles

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '022-bind-roles'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/022-bind-roles'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/bind-roles.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where Staff has different assignments for scoring and validation. Exercise US1 and verify that each assignment displays its own effective model, prompt source and allowed tools.
2. Reset the fixture. Use a case where the host cannot deliver the system prompt or a skill requests a forbidden tool. Exercise US2 twice and verify that the unmet capability is visible and no project context is sent.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
