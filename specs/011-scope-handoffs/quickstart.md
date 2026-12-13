# Verify 011-scope-handoffs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '011-scope-handoffs'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/011-scope-handoffs'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/scope-handoffs.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a correction includes R1 scored 8 and advisory R2 scored 5. Exercise US1 and verify that only R1 is required work and the shared scope digest matches the approved draft.
2. Reset the fixture. Use a case where a permitted filename points outside the run or the parent digest changed. Exercise US2 twice and verify that zero external bytes are returned and the run identifies the broken reference.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Prepare a valid manifest, revoke its destination before opening it and count zero returned bytes. Test a directory junction as a separate denial.

## Parent acceptance cases

| ID  | Scenario                                                                                                                      | Expected end-to-end result                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| A06 | Send approved criteria and two findings scored 8 and 5. Interrupt saving the plan.                                            | Only the score-8 issue becomes correction input. Advisory evidence remains discoverable. Incomplete files cannot start implementation. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape.                   | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification.     |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied.  |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
