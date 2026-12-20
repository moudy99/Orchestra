# Evidence · Keep the button across upgrades

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-20 · Started from main at f6a19c4 (3.5.2). The owner reported that an install took more than 15 minutes and printed the whole build output, that the View menu is hidden until Alt is pressed, and that T3 Code showed a missing custom frontend right after uninstall.

## T001 and T002 · Offline

`tests/reuse-button.test.ts` covers reuse across versions with LF and CRLF sources, a rebuild after any button source change or a missing fingerprint, the all-or-nothing active copy and its removal, the frontend check for uninstall, calls from earlier versioned entries and the three build steps. `npm run check` passed with 857 tests, 854 passing and 3 skipped. `npm run package` wrote 3.5.3 with `interface/fingerprint.mjs` in the payload and the fingerprint bundled into the installer.

## Review

A local review subagent found no blocking defect. Fixed from its findings: `active` is written only after reuse is confirmed or a build succeeds, all drafts are written before any rename, the workflow-only warning now says the button runs the earlier version, the uninstall check runs before the confirmation prompt, a missing Node.js prints one error, the added-file test uses its own version, and FR-002 matches the reuse rule across T3 updates. Kept as is: the fingerprint covers only the button's sources, because the readers of `library.json`, the run steps files and the stop command live in those sources, and `docs/PHASE_0_SPIKE.md` stays a historical record.
