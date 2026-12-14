# Verify 029-follow-runs

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Follow the fixture and live-evidence rules in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '029-follow-runs'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/029-follow-runs'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/show-team-chat.test.ts tests/inspect-workflow.test.ts tests/configure-project.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Exercise US1, US4 and US7 once each from the precondition in the [contract](contracts/behavior.md) and verify its expected observation.
2. Reset the fixture. Exercise US2, US5 and US8 twice each and verify each refusal with zero unintended effects.
3. Run the US3, US6 and US9 regressions on a fresh fixture and a repeat.
4. Reopen the observations without resending the actions. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A13 | Primary reaches quota, first alternate resolves to the same pair, next is available. Repeat with denial, cancellation and ambiguous write. | The unique eligible alternate receives the same approved context only in the capacity case. Previous steps stay complete. No write is repeated. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A20 | Use keyboard-only navigation, 200% text scaling, narrow width, long labels, reload mid-edit, conflicting saves and Back. | No lost draft, hidden error, trapped focus, inaccessible graph action or silently overwritten revision. Normal chat still sends once when Orchestra is off. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |
| A22 | Archive and rename the source workflow. Reopen an old run and choose rerun. | Old results use the pinned names and instructions. Rerun uses a new ID with preflight and fresh authorization. It cannot mutate the original. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the nine stories.
