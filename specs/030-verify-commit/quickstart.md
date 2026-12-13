# Verify 030-verify-commit

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '030-verify-commit'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/030-verify-commit'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/verify-commit.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where the leased Implementer supplies the authorized patch at H0. Exercise US1 and verify that recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree.
2. Reset the fixture. Use a case where a hook fails, an extra path is staged or another writer changes HEAD. Exercise US2 twice and verify that no unverified revision is accepted and all pending user changes remain available.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Inject a different commit after the expected tree is recorded. Require reconciliation and zero automatic follow-up commits or branch resets.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A15 | Use a dirty repository, unrelated changes, overlapping writers, failed hooks and a new external commit. | Never discard user data. Reject unexpected staged changes or parent. Report exact blocker. No remote push, reset or force update. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
