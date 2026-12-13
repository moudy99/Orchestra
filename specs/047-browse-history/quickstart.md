# Verify 047-browse-history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '047-browse-history'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/047-browse-history'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/browse-history.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where two runs share a timestamp and the team is renamed then archived. Exercise US1 and verify that both runs remain reachable once with pinned names and the prior filters restored.
2. Reset the fixture. Use a case where the project is detached or access is revoked during pagination. Exercise US2 twice and verify that the unavailable state is visible and no other project’s results are shown.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |
| A22 | Archive and rename the source workflow. Reopen an old run and choose rerun. | Old results use the pinned names and instructions. Rerun uses a new ID with preflight and fresh authorization. It cannot mutate the original. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
