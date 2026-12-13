# Verify 020-bound-corrections

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '020-bound-corrections'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/020-bound-corrections'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/bound-corrections.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where one review batch contains two required IDs with remaining allowance. Exercise US1 and verify that one round is charged once and both issues receive one attempt.
2. Reset the fixture. Use a case where a previously charged defect returns under an alias after restart. Exercise US2 twice and verify that the run pauses with its history and no new round or planning action is written.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Use three prior review rounds and two QA rounds. Reject another QA round even when its category has room. Compare every counter before and after.

## Parent acceptance cases

| ID  | Scenario                                                                                                                        | Expected end-to-end result                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A09 | Evaluate empty review, 0, 5, 5.1, 10, a mixed batch, -1, 11 and a missing decision.                                             | Only scores above 5 within range enter planning. Empty input requires complete empty coverage. Invalid evidence cannot pass.                                                        |
| A11 | Two testers report the same symptom and one unrelated defect. Staff confirms one, rejects one and leaves one ambiguous.         | Preserve aliases, require evidence for every disposition and pause on ambiguity. All valid bugs return to planning and force review and fresh tests on the next head.               |
| A12 | Exercise review rounds 3/4, QA rounds 3/4, total rounds 5/6, attempts per issue 2/3 and visits 100/101. Restart between visits. | The first value is allowed when other budgets permit. The second pauses before more work. A renamed unresolved issue retains its history. Test 30/240 minute boundaries separately. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
