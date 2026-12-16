# Design · Conducted runs in the Orchestra window (3.0, part 4)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Where the data comes from

The journal already holds everything but names: `issued[step].at` is when a step was handed out, an entry's `at` is when its result was recorded, and an agent's entry holds its subagent thread. `instructions()` now also stores the agent's title, role, stop and model in `issued[step]`, taken from the same `castOf()` that names the delegate instruction.

`src/adapters/conductor/view.ts` turns a journal and its settled outcome into a `RunView` with pure functions: `viewOf` for one run, `indexOf` for the list. `finish()` calls the optional port `publish` with the view after it saved the journal.

## Publishing

`src/adapters/conductor/publish.ts` does the writing and `extension/bin/orchestra-run.ts` wires it to the port under one lock for all runs. It writes `data/runs/<ticket>.view.json`, then for each interface folder that carries Orchestra's marker it writes `orchestra/runs/<ticket>.json` and rewrites `orchestra/runs.json` from the stored views, newest 50. The path is checked with `unlinkedPath`, as the library publish does, and a stored view counts only when its ticket is a plain name that matches its file name. A listed run whose file is missing is written again, and run files that left the list are removed. Errors go to stderr and the command's reply is unchanged.

`orchestra-run publish` writes every listed run again. `scripts/setup.ts` runs it after the button is built, next to `orchestra-lib publish`.

Two runs can finish a command at once, each under its own lock, so publishing takes a second lock shared by all runs. Each publish reads the stored views and writes the list while it holds that lock.

## The interface

- `runs.ts` holds the pure part with no imports, so the Node tests load it: parsing the two files, finding a thread's run by ticket then by thread, the footer words, the button's activity, durations, and rows for the existing `groupRuns`.
- `state.ts` gains `useRunIndex` and `useRunView`, which fetch the published files without caching every few seconds.
- `OrchestraRunDetails.tsx` is the details of a conducted run: header, the lineup with the working agents and the models used, the steps, and the report or the stop reason.
- `OrchestraRuns.tsx` merges conducted runs with T3's runs into the same grouped list. An id that starts with `run:` is a conducted run.
- `OrchestraSwitch.tsx` reads the thread's run from the list instead of T3's workflow queries.

## Removed

`OrchestraRunNotices.tsx`, `AgentApproval.tsx`, `useThreadRun` and `useAutoApproval`, the notice, activity and approval rules in `logic.ts` with their tests, and the patches P8 (notices under the call), P9 (exporting T3's question card) and P10 (renaming steps in T3's feed). The build now patches the composer and the user message row only.

## Tests

- `tests/conduct-thread.test.ts`: the view after each command, a question waiting then answered, a finished and a stopped run, the end time of a finished run, a journal from before agents were named, the list keeping the newest.
- `tests/conduct-publish.test.ts`: the files written to a built interface, a damaged or misnamed stored view, missing and extra run files, and a redirected runs folder.
- `tests/orchestra-ui-logic.test.ts`: parsing, the thread's run, the footer words and activity, the rows, durations and models.
- `tests/payload-coverage.test.ts` and `tests/interface-patches.test.ts` cover the changed file list and patches as before.
