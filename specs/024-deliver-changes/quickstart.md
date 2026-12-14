# Verify 024-deliver-changes

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '024-deliver-changes'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/024-deliver-changes'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/isolate-workspace.test.ts tests/verify-commit.test.ts tests/review-revisions.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Exercise US1, US4 and US7 once each from the precondition in the [contract](contracts/behavior.md) and verify its expected observation.
2. Reset the fixture. Exercise US2, US5 and US8 twice each and verify each refusal with zero unintended effects.
3. Run the US3, US6 and US9 regressions on a fresh fixture and a repeat.
4. Reopen the observations without resending the actions. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

## Parent cases

| Case | Check |
| --- | --- |
| A08 | Kill before dispatch, during delivery and after commit. Adopt a proven commit once. Ambiguity pauses. |
| A09 | Only scores above 5 within range enter planning. Empty review needs complete empty coverage. |
| A12 | Round, attempt and visit limits allow the first value and pause at the next. A renamed issue keeps its history. |
| A13 | Only the unique eligible alternate receives the approved context, and only for capacity. |
| A14 | No work crosses a barrier. Uncommitted files survive. A late event cannot complete a cancelled run. |
| A15 | A dirty repository, overlapping writers, failed hooks and an external commit never lose user data. No push, reset or force update. |

Record the verified subset in [progress](progress.md). Cross-feature checks remain open until integrated.
