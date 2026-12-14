# Verify 022-own-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use the fixtures and live-evidence limits in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '022-own-runs'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/022-own-runs'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/own-runs.test.ts tests/journal-conformance.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Exercise US1, US4 and US7 once each from the [contract](contracts/behavior.md) table and check the expected observation independently of the action.
2. Reset the fixture before each refusal. Exercise US2, US5 and US8 twice each and confirm zero unintended effects.
3. Run the US3, US6 and US9 checks on a fresh fixture and a repeat.
4. Skip US7–US9 when the owner decision selected the host owner, and record why.
5. Reopen the observations without resending any action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A08 | Kill the worker before dispatch, during delivery and after a successful commit before its acknowledgement. | Before dispatch the operation can start once. Uncertain delivery is reconciled. A proven commit is adopted once. Ambiguity pauses without another write. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |

Use the relevant part of each case. Cross-feature outcomes stay open until integrated. A source demo alone proves no story.
