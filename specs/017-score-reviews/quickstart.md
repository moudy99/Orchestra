# Verify 017-score-reviews

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '017-score-reviews'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/017-score-reviews'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/score-reviews.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a review contains R1, R2 and R3 on H1. Exercise US1 and verify that one batch contains only R2 and R3 in review order and R1 stays visible.
2. Reset the fixture. Use a case where a finding is missing, repeated or from another revision. Exercise US2 twice and verify that no correction or tester group opens and the missing evidence is identified.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Compare scores 0, 5, 5.1, 10, -1 and 11. Require one reason per ID. Verify an explicit empty review separately from an absent review.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A06 | Send approved criteria and two findings scored 8 and 5. Interrupt saving the plan. | Only the score-8 issue becomes correction input. Advisory evidence remains discoverable. Incomplete files cannot start implementation. |
| A09 | Evaluate empty review, 0, 5, 5.1, 10, a mixed batch, -1, 11 and a missing decision. | Only scores above 5 within range enter planning. Empty input requires complete empty coverage. Invalid evidence cannot pass. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
