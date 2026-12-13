# Verify 045-inspect-workflow

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '045-inspect-workflow'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/045-inspect-workflow'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/inspect-workflow.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where a team returns to Planner twice and two testers are now active. Exercise US1 and verify that prior evidence stays selected while both views agree on active work, head and remaining limits.
2. Reset the fixture. Use a case where a pause is pending or a tester is missing. Exercise US2 twice and verify that the blocker names the outstanding assignment and no new action is sent.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A20 | Use keyboard-only navigation, 200% text scaling, narrow width, long labels, reload mid-edit, conflicting saves and Back. | No lost draft, hidden error, trapped focus, inaccessible graph action or silently overwritten revision. Normal chat still sends once when Orchestra is off. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
