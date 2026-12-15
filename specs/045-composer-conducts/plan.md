# Design · The Orchestra button starts the conductor (3.0, part 2)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## The call target

The composer writes `Before anything else, read and follow <path>` as the last line of its call. The path is fixed when the interface is built: `extension/interface/build.mjs` takes `--entry`, and its default was `call.md` beside the interface folder. The default is now `conduct.md`. Nothing else in the call changes, because part 1 kept the call format.

- `scripts/setup-host.ts` `interfaceReady` compares the built interface's recorded entry with `versions/<version>/conduct.md`. A build made for `call.md`, or for another version, is rebuilt.
- `useOrchestraSend.ts` derives the designer's entry from the same path, now by replacing `conduct.md` with `designer.md`.

## The payload

`scripts/payload-sources.ts` adds `conduct.md`, `orchestra-run.cmd` and `bin/orchestra-run.cjs`, and drops `call.md` and `start-orchestra.cmd`. The conductor command is one bundled file, so it needs nothing under `lib`.

`lib` now holds only what the 1.x `orchestra-full-team` workflow imports: `full-team.js`, `briefs.js`, `stages.js`, `requests.js`, the library reader, `git/head.js`, `decisions.js` and `team.js`, plus the two Full Team JSON files. The second is still the library's starter.

## Not registering the 2.0 run workflow

The installer already registers a workflow only when the build ships the file it needs, and removes a marked workflow file that the new build no longer has. That is how a build without the save workflow drops `orchestra-save.ts`. The `orchestra` workflow needs `lib/adapters/t3/orchestra.js`. With that file gone from the payload, `orchestra.ts` is not written, and one left by 2.0.x is removed on install.

The registration code does not change. The list of workflows and the text of each workflow file stay as they are, because the installer and the uninstaller need them to recognise what 2.0.x wrote.

`scripts/setup.ts` gains two guards. It refuses the install while T3 lists an Orchestra workflow run as running, waiting or paused. When T3 cannot list its runs, the install goes on as before. And when the button is not rebuilt but an earlier build exists, it warns that the earlier button still calls the removed workflow.

## The two engine fixes

- `src/adapters/t3/kinds/requirements.ts`: the rule sent with both the first and the revised requirements task gains the commit sentence.
- `src/adapters/t3/orchestra.ts`: the Retry description loses "Counts only from the T3 Code app". The 1.x workflow in `full-team.ts` keeps it, because there it is still true.

## Version

`3.0.0-dev.1`, so the build can be installed on the owner's machine for the live check without being a release.

## Security

- No new input reaches a command line or a path: the call format and the command are those reviewed in part 1.
- The installer still refuses an `orchestra.ts` it did not write, and removes only one carrying its own marker.
- Removing the 2.0 run workflow removes a way to start runs from the `t3` command line. The conductor's checks are described in [part 1](../044-thread-conductor/plan.md#trust).
