# Verify 023-fallback-models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '023-fallback-models'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/023-fallback-models'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/fallback-models.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where the primary is out of quota and the first alternate resolves to the same binding. Exercise US1 and verify that one new attempt receives the same approved input digests and the change is attributed.
2. Reset the fixture. Use a case where the primary was denied a tool or its write is uncertain. Exercise US2 twice and verify that no alternate receives data and the run shows the precise recovery action.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Simulate A, duplicate A, denied B and usable C. On confirmed refusal of C assert two distinct attempts and no send to B or a prior pair.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A13 | Primary reaches quota, first alternate resolves to the same pair, next is available. Repeat with denial, cancellation and ambiguous write. | The unique eligible alternate receives the same approved context only in the capacity case. Previous steps stay complete. No write is repeated. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
