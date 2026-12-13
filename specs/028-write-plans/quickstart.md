# Verify 028-write-plans

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '028-write-plans'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/028-write-plans'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/write-plans.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where C1 through C3 are approved on H0 and only R1 requires a fix. Exercise US1 and verify that each criterion is mapped, R1 is required once and advisory R2 is visible outside required work.
2. Reset the fixture. Use a case where a task depends on itself, omits R1 or expands scope. Exercise US2 twice and verify that the prior plan and approved draft survive and implementation remains blocked.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A06 | Send approved criteria and two findings scored 8 and 5. Interrupt saving the plan. | Only the score-8 issue becomes correction input. Advisory evidence remains discoverable. Incomplete files cannot start implementation. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
