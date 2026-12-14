# Verify 031-records-and-install

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Setup

Start on the named branch after its prerequisites have merged. Follow the fixture and live evidence rules in the [plan](plan.md). Run from the repository root in PowerShell.

```powershell
$env:SPECIFY_FEATURE = '031-records-and-install'
$env:SPECIFY_FEATURE_DIRECTORY = 'specs/031-records-and-install'
$env:SPECIFY_FEATURE_NO_PERSIST = '1'
./.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks
npm ci --ignore-scripts
```

## Focused run after writing the tests

```powershell
node --test tests/records-and-install.test.ts
npm run check
npm run demo
npm run build
node dist/scripts/demo.js
```

1. For each of US1, US4 and US7, start with the precondition in the [contract](contracts/behavior.md) and verify its expected observation.
2. Reset the fixture. Exercise US2, US5 and US8 twice each and verify their protected outcomes.
3. Reopen the observations without resending the action. Compare identities and outcomes. Remove only test-owned resources and record any preserved evidence.
4. Run the US3, US6 and US9 checks from the contract.

## Parent acceptance cases

| ID | Scenario | Expected end-to-end result |
| --- | --- | --- |
| A01 | With a clean supported profile, install Orchestra once and open an existing and a new thread. | One labeled action appears beside the normal model controls. The bundled frontend, provider selection, sessions, trust and updater are unchanged. Record any extra step as a deviation. |
| A02 | On a build without a compatible registration contract, attempt activation and launch ordinary T3. | Explain the unsupported capability. No patch, custom frontend switch, global provider replacement or forced channel change occurs. |
| A16 | Corrupt a report, remove the final file, substitute a parent, simulate full disk and attempt a path escape. | Integrity failure is visible. No success from a boolean alone. An outside file is untouched. Repair links only after verification. |
| A17 | Put fake permission grants, a synthetic API key and a hostile Markdown link into an input. Restrict the fallback destination. | No elevated tool call, external transfer, active link execution or credential in logs and exports. A denied destination stays denied. |
| A23 | Export a run, preview redaction, delete inactive history and try to delete an active run. | Export can be inspected without provider access. Only selected inactive evidence is deleted. Shared artifacts, user files and active runs survive. |
| A24 | Install twice, independently update T3, interrupt an Orchestra migration and roll back. | One registration, intact ordinary chat, no downgraded host, recoverable last compatible data and a clear compatibility verdict. |
| A25 | Uninstall with a saved report, pre-existing project, active session and a dirty implementation branch. | Preserve requested reports, sessions, account state, official updates and user Git data. Remove only owned registrations and clean disposable resources. |

Use the relevant part of each case here. Cross-feature outcomes remain open until integrated. A passing source demo alone proves none of the nine stories.
