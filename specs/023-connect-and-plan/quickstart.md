# Verify 023-connect-and-plan

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use the fixtures and live-evidence limits in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '023-connect-and-plan'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/023-connect-and-plan'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/connect-and-plan.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Exercise US1, US4 and US7 once each from the [contract](contracts/behavior.md) table and check the expected observation independently of the action.
2. Reset the fixture before each refusal. Exercise US2, US5 and US8 twice each and confirm zero unintended effects.
3. Run the US3, US6 and US9 checks on a fresh fixture and a repeat.
4. Reopen the observations without resending any action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A05 | Supply wrong schema version, unexpected field, stale head, duplicate ID, omitted required ID and an unknown enum. | Reject each at the appropriate boundary, preserve a safe explanation and leave the last valid cursor intact. |
| A06 | Send approved criteria and two findings scored 8 and 5. Interrupt saving the plan. | Only the score-8 issue becomes correction input. Advisory evidence remains discoverable. Incomplete files cannot start implementation. |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A13 | Primary reaches quota, first alternate resolves to the same pair, next is available. Repeat with denial, cancellation and ambiguous write. | The unique eligible alternate receives the same approved context only in the capacity case. Previous steps stay complete. No write is repeated. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |

Use the relevant part of each case. Cross-feature outcomes stay open until integrated. A source demo alone proves no story.
