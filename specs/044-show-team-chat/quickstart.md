# Verify 044-show-team-chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '044-show-team-chat'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/044-show-team-chat'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/show-team-chat.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where two testers run while one falls back. Exercise US1 and verify that the current attempt remains selected and each tester retains its own history and final response.
2. Reset the fixture. Use a case where a second tab answers an open question. Exercise US2 twice and verify that the stale action closes without another answer and my scroll and unsent feedback survive.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
