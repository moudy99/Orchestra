# Verify 027-interview-user

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '027-interview-user'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/027-interview-user'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/interview-user.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where D1 leaves collision handling open. Exercise US1 and verify that D2 shows the new criterion, what changed and no repeated question about uniqueness.
2. Reset the fixture. Use a case where an earlier tab presents D1 after D2 was issued. Exercise US2 twice and verify that D2 remains current and no approval or planning action is accepted.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Remove C2 and edit C3 on the next draft. Compare removed and changed IDs, reopen the question and verify old approval does not transfer.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A05 | Supply wrong schema version, unexpected field, stale head, duplicate ID, omitted required ID and an unknown enum. | Reject each at the appropriate boundary, preserve a safe explanation and leave the last valid cursor intact. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
