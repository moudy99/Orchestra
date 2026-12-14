# Verify 021-bind-models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use the fixtures and live-evidence limits in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '021-bind-models'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/021-bind-models'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/bind-models.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

Run the [scenario matrix](contracts/behavior.md) with the repeat counts in the [spec](spec.md). Reopen without resending. Clean up only test resources.

## Parent cases

| Case | Check |
| --- | --- |
| A03 | Reconnect a second mock agent. Preserve the input digest and attempt attribution. Leave unknown actual models unknown. |
| A12 | Visits 100/101 across restart, 30/240 minutes ±1 ms. Keep spec 020 correction limits unchanged. |
| A13 | Skip duplicate A and denied B for C. Repeat with permission denial, cancellation and uncertain write. |
| A14 | Simulate lease loss and late results. Respect cancellation barriers and reconcile effects. |
| A17 | Use synthetic secrets, false grants and restricted destinations. Verify no disclosure or elevation. |

Record the verified subset in [progress](progress.md). Live host, UI and cross-feature checks remain open.
