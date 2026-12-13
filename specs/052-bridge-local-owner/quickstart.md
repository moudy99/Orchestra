# Verify 052-bridge-local-owner

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable. Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '052-bridge-local-owner'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/052-bridge-local-owner'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/bridge-local-owner.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. Start with a case where the owner decision selected local execution and a verified T3 bridge exists. Exercise US1 and verify that the original receipt and missing events are recovered without a second dispatch.
2. Reset the fixture. Use a case where a remote peer, unsupported protocol, forged actor or oversized message is presented. Exercise US2 twice and verify that no project data is read and no work is scheduled.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.

4. Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A03 | Run two mock agents with different provider instances. Interrupt the second, then reconnect. | The second receives the exact first report digest. The UI maps output to the correct attempt and actual model. Record unknown model identity honestly. |
| A04 | Revise draft D1 into D2. Submit a stale D1 approval, a model-authored approval, then two identical valid D2 decisions. | No dispatch on stale or forged answers. Exactly one plan follows the authenticated D2 answer. Both tabs show the same result. |
| A07 | Double-click Send, lose the response, restart and submit the same request key with changed data. | One accepted run, one dispatch and a conflict for the changed request. A second deliberate run has a distinct ID. |
| A14 | Cancel a writer during dispatch, pause while testers finish, lose a lease and deliver a late success. | No new work crosses the barrier. Reconcile external effects and preserve uncommitted files. A late event cannot turn cancelled into completed. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A21 | Stream two testers and a fallback at once, reconnect after a sequence gap and replay earlier events. | Chat, graph, history and reports agree on status, step, revision, actual model and latest sequence. No duplicated messages or forced loss of scroll. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the three stories.
