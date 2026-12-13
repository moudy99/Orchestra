# Verify 019-validate-defects

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '019-validate-defects'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/019-validate-defects'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/validate-defects.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where Functional and UI identify one stale save and Regression identifies a baseline issue. Exercise US1 and verify that one required defect references both reproductions and the rejection retains its rationale.
2. Reset the fixture. Use a case where two possible matches disagree or a defect has no decision. Exercise US2 twice and verify that the ambiguous items stay unresolved and completion is blocked.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Compare matching titles on different criteria and two titles for one verified reproduction. Retain all three original references and the correct number of canonical issues.

## Parent acceptance cases

| ID  | Scenario                                                                                                                        | Expected end-to-end result                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A11 | Two testers report the same symptom and one unrelated defect. Staff confirms one, rejects one and leaves one ambiguous.         | Preserve aliases, require evidence for every disposition and pause on ambiguity. All valid bugs return to planning and force review and fresh tests on the next head.               |
| A12 | Exercise review rounds 3/4, QA rounds 3/4, total rounds 5/6, attempts per issue 2/3 and visits 100/101. Restart between visits. | The first value is allowed when other budgets permit. The second pauses before more work. A renamed unresolved issue retains its history. Test 30/240 minute boundaries separately. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
