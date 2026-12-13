# Verify 008-decode-reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '008-decode-reports'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/008-decode-reports'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/decode-reports.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a complete review on H1 with an explicit empty findings list. Exercise US1 and verify that one empty review is accepted and remains distinguishable from no report.
2. Reset the fixture. Use a case where two results share an issue ID or a score is text. Exercise US2 twice and verify that the offending field is identified and zero results from that batch advance.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Exercise all eight kinds against a valid instance, an unknown property, a missing required field and a nonmatching version. Assert field paths and no partial acceptance.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A05 | Supply wrong schema version, unexpected field, stale head, duplicate ID, omitted required ID and an unknown enum. | Reject each at the appropriate boundary, preserve a safe explanation and leave the last valid cursor intact. |
| A09 | Evaluate empty review, 0, 5, 5.1, 10, a mixed batch, -1, 11 and a missing decision. | Only scores above 5 within range enter planning. Empty input requires complete empty coverage. Invalid evidence cannot pass. |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
