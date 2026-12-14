# Verify 030-inspect-history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '030-inspect-history'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/030-inspect-history'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/inspect-history.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Exercise US1, US4 and US7 from their preconditions and verify each accepted outcome in the [spec](spec.md).
2. Reset the fixture. Exercise US2, US5 and US8 twice each and verify each refused outcome.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.
4. Run the US3, US6 and US9 checks.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |
| A22 | Archive and rename the source workflow. Reopen an old run and choose rerun. | Old results use the pinned names and instructions. Rerun uses a new ID with preflight and fresh authorization. It cannot mutate the original. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the nine stories.
