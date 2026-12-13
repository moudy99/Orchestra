# Verify 009-correlate-results

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '009-correlate-results'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/009-correlate-results'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/correlate-results.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where attempt A2 is bound to thread T2 and H2 with input digest D. Exercise US1 and verify that one result is eligible for acceptance and the second delivery returns the existing disposition.
2. Reset the fixture. Use a case where A1 was superseded or a parent digest differs. Exercise US2 twice and verify that it is classified as stale with zero progress on H2.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Replay E7 from a different trusted source, then reuse the original key with changed bytes. Verify source isolation and an immutable original digest.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A05 | Supply wrong schema version, unexpected field, stale head, duplicate ID, omitted required ID and an unknown enum. | Reject each at the appropriate boundary, preserve a safe explanation and leave the last valid cursor intact. |
| A10 | Run one tester, then three out of order. Send one duplicate, a report from the previous head and a missing required result. | Join only the exact expected set. Store one result per tester. A stale or duplicate delivery cannot replace the missing member. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
