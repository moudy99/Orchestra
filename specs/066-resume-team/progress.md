# Evidence · Continue the same team run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-19 · Source review found an unconditional planner instruction to reread code, a repeated requirements report, a terminal idle stop and no persistent reference to an active child. Started from main at 5bced8c. Installed desktop file version 0.1.17, supported baseline 0.1.16.

## T001 · Handoffs

Both new discovery tests failed before the change. A synthetic planner call using the same 500 repeated criteria as the regression fixture shrank from 23,661 characters at 5bced8c to 13,460 with discovery. The approved text occurs once. The comparison used `start` from `tests/support/orchestra.ts` on both revisions, the same request and the new analyst's short code map. These counts measure prompt characters only. Oversized notes remain in the journal. The planner receives a bounded excerpt. A synchronous handoff now shares one Git snapshot between consecutive readers.

## T002 · Recovery

The conductor tests replay saved JSON through a two-day pause, stale checkpoint, wrong thread, failed writer lookup, manual stop and mixed parallel results. With one failed tester on an unchanged commit the retry dispatches one agent instead of three. A stale report does not count. Old journals keep their original retry behavior. The CLI test runs separate Node processes against an isolated profile and simulated T3 command. It removes the intake file after start and checks that a resumed child retains its identity and only the latest turn supplies evidence.

## T003 · Composer

The composer tests cover the idle grace period, a waiting question, disabled mode, designer commands, terminal states, mismatched threads, message tampering and previously patched source. Publishing an older idle stop shows Paused after refresh and preserves explicit stops. No live host interaction, model call, install, trust change or release was performed.

## T004 · Verification

- `npm ci --ignore-scripts` and the PowerShell prerequisite check with `SPECIFY_FEATURE_DIRECTORY=specs/066-resume-team` passed. `npm run check` with a disposable 0.1.16 source fixture passed 826 of 828 tests. The file symlink test needs Windows Developer Mode. The unreadable lock test skips Windows. No failures.
- `npm run demo` completed one review correction and one QA correction. `npm run package` and `npm pack ./.run/npm --ignore-scripts --pack-destination .run/066` produced 3.4.0-dev.1 locally. All 49 packaged payload files matched their sources.
- Applied the interface patches twice to disposable sources from tags v0.1.16 and v0.1.17 and ran TypeScript 6.0.3 with `tsc --noEmit -p apps/web/tsconfig.json`. Both passed. The first 0.1.17 experiment exposed three moved anchors, a renamed hook and incompatible 0.1.16 dependencies. Rechecked with the 0.1.17 workspace and its frozen dependencies after adapting the patches and hook. A React server render with fixture dependencies verified paused text, a non-pulsing route marker and a follow-up with its original visible text.
- Source inspection of T3's delegated task service shows that client request IDs are scoped to a provider session. Across sessions the saved child ID and task checks are essential. A lost receipt, inaccessible child or changed permission mode can still require reconciliation. Keep 0.1.17 outside the supported list until observed.

## T005 · Live trial

2026-12-19 · Authorized test of Full Team revision 1 on the installed Windows T3 Code 0.1.17 CLI. Started a loopback server with a separate `T3CODE_HOME`, local Orchestra data and a disposable plain folder. Sent a composer-generated call with `t3 thread send`. Playwright loaded the locally built 0.1.17 frontend with the entry path mapped to the test package. Ordinary chat worked before the call and again with Orchestra off after the run.

The analyst inspected a 13-byte file and asked about line endings. Chose LF in the question UI. The revised handoff and planner task included the observed CRLF and the agreed LF requirement. Stopped the conductor after the planner finished and before its result was submitted. The first pause attempt exposed a rejected Windows short path. Allowed the tilde in the quoted command path, kept shell metacharacter tests and rebuilt. The menu displayed Paused after the grace period and still showed the planning step after reload. A normal follow-up carried the original ticket and thread. The conductor collected the finished planner and advanced to implementation. One writer, one reviewer, three testers and the reporter finished. Only the target file changed. Its 16 bytes matched the expected UTF-8 text with one LF and no BOM.

Nine child threads completed in a run spanning 628 seconds from the first journal entry to completion, including the question, manual interruption and test setup. T3 reported 1,809,186 input tokens including 1,435,516 cached, and 8,723 output tokens across those children. This excludes the conductor. The planner took 20.3 seconds and used three tools. No grep commands appeared, but it rechecked the file. Removed the conflicting request to verify all observations from `kinds/common.ts` and tightened `kinds/design.ts`. The prompt regression and short-path tests failed before the fixes and passed after. There is no matched live baseline or billing comparison.

The browser harness exited while watching the short path during parallel testing. The team still completed. For a separate recovery replay, started the disposable server again and used the installed CLI on a copy of the journal truncated after one tester result. The other two real T3 threads had finished. With both an immediate follow-up and a simulated earlier idle stop, `resume` kept the settled result, collected the two matching reports and offered only the final reporting step. A stale checkpoint was refused, a manual stop stayed final and the file remained unchanged. This exercises the real thread reader with reconstructed checkpoints. An interruption while testers are still running remains T007.

## T006 · Installed build

2026-12-19 · Added the matching 0.1.17 desktop and server pair in `scripts/payload-sources.ts` after the live observation. Kept the 0.1.16 pair. Added a read-only check in `scripts/setup-host.ts` and `scripts/setup.ts` so status and doctor compare the selected build marker to the installed versions. The installer test covers the old folder, a newer marker in the same folder, missing or unrelated selections and invalid settings.

`npm run check` passed 827 of 829 tests with the same two Windows skips. `npm run demo`, `npm run package` and the local pack passed. Verified a backup of 1,126 frontend files. Ran `node .run/npm/cli.cjs install --yes` using the prebuilt 0.1.17 frontend. Verified 49 installed package files against source. With explicit approval, staged the same assets in the existing trusted directory and replaced its index last. All 1,100 build files matched. The directory retains the 0.1.16 name. The desktop trace recorded a successful reload command, websocket reconnect and renderer ready within 4.4 seconds. The server PID and selected directory stayed unchanged. `node .run/npm/cli.cjs doctor` showed the selected and registered 3.4.0-dev.1 build for 0.1.17, seven orchestrations and an unchanged library. Ten prior runs remained listed. No release or host binary change.

For UI rollback use **View → Restore Bundled Frontend**. A local backup of the prior custom frontend, registration pointer, workflow scripts and library is under the user's local Orchestra Backups folder. Finish new runs before reverting to older code. T007 needs a matched test project and a live interruption during parallel execution.

## T008 · Compatibility across T3 releases

2026-12-19 · Supersedes the explicit pair list in T006 for the 3.4.0 package. The new manifest declares `thread-reader` with no version allowlist. The Windows preflight, verifier and setup share a check for a matching desktop and server and the message and JSON options of `t3 thread show --help`. Legacy packages keep their pair lists. Setup reuses a selected build for the same Orchestra version. An explicit rebuild uses the host tag first and can fall back once to a tested UI source. The marker records both the desktop target and actual source. Project and npm READMEs and the guide describe the behavior.

Verified the packaged installer on a disposable Windows fixture that advertised 12.34.56-preview.2, then 50.9.0. It reused the selected frontend with no build directory or settings change. Tests cover absent flags, mismatched server, pinned manifests, exact-source checkouts and fallback failure. These are simulated versions. Only the installed T3 0.1.17 was exercised live in this trial. Interface changes to subagents, frontend protocols or CLI output can still need code changes.

## T009 · Review and release

2026-12-19 · Independent pre-push review against 5bced8c. All five findings accepted. No rejections.

| Finding | Resolution and verification |
| --- | --- |
| High · The composer could start a duplicate during an index refresh | Keep the local ticket until acknowledged. Hold the draft on initial load. Keep identifiers of finished runs outside the visible history. Tested stale, empty and terminal indexes. |
| High · A moved branch tip could trigger a second writer | New journals ask before retrying a writer. Tested changed tip, repeated resume and explicit Retry. Old journals preserve replay decisions. |
| Medium · Unknown journal formats were rewritten | Check identity, schema and collection shape on start and reopen. Tested refusal with unchanged bytes. |
| High · A live recovery lock could expire during child reads | Prefer the owner's process state. Use age only for incomplete lock files. Tested an old lock held by a live PID. |
| Medium · Explicit rebuild could identify an older selected directory as the new build | Compare directories for rebuild guidance and report the actual fallback source. Tested different directories with identical Orchestra versions. |

After fixes, `npm run check` passed 837 tests with two Windows skips. `npm run demo` completed. `npm run package` and `npm pack ./.run/npm --ignore-scripts --pack-destination .run/066` produced 3.4.0 with 50 matching payload files. The release is ready for repository validation, rebase merge and publication through the npm trusted publisher.

The stable button rebuilt from v0.1.17 and passed `tsc --noEmit -p apps/web/tsconfig.json`. Repeated the authorized in-place upgrade with a fresh backup. Verified all 50 installed files, all 1,100 frontend files, unchanged library bytes, a successful WebSocket reconnect and renderer ready 2.07 seconds after activation. Doctor showed 3.4.0 as both registered and selected. The disposable T3 profile was removed.
