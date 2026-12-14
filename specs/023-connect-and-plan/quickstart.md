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

## Parent cases

| Case | Check |
| --- | --- |
| A03 | A reconnected second agent receives the first report digest. Unknown models stay unknown. |
| A04 | Stale, forged and duplicate D2 approvals produce exactly one plan. |
| A05 | Wrong versions, unexpected fields, stale heads, duplicate or omitted IDs and unknown values are rejected at the boundary. |
| A06 | With scores 8 and 5 only the score-8 issue is required. Advisory evidence stays visible. |
| A08 | Kill before dispatch, during delivery and after commit. Adopt a proven commit once. Ambiguity pauses. |
| A13 | Only the unique eligible alternate receives the approved context, and only for capacity. |
| A17 | Synthetic secrets, false grants and hostile links cause no disclosure or elevation. |

Record the verified subset in [progress](progress.md). Live host, UI and cross-feature checks remain open.
