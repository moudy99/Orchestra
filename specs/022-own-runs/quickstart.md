# Verify 022-own-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Start on the named branch after its prerequisites merge. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '022-own-runs'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/022-own-runs'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
node --test tests/own-runs.test.ts tests/journal-conformance.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

Run the [scenario matrix](contracts/behavior.md) with the repeat counts in the [spec](spec.md). Skip US7–US9 if the T3 owner is selected and record why. Reopen without resending. Clean up only test resources.

## Parent cases

| Case | Check |
| --- | --- |
| A03 | Interrupt and reconnect a second mock agent. It receives the first report digest. Leave unknown models unknown. |
| A04 | Stale, forged and duplicate D2 approvals produce exactly one plan. |
| A07 | A repeated request key gives one run and one dispatch. Changed data conflicts. |
| A08 | Kill before dispatch, during delivery and after commit. Adopt a proven commit once. Ambiguity pauses. |
| A14 | Cancellation barriers hold. A late event cannot complete a cancelled run. |
| A16 | Corruption, a missing file, full disk and a path escape are visible and touch no outside file. |
| A17 | Synthetic secrets, false grants and hostile links cause no disclosure or elevation. |
| A21 | Reconnecting after a sequence gap shows one consistent status without duplicates. |

Record the verified subset in [progress](progress.md). Live host, UI and cross-feature checks remain open.
