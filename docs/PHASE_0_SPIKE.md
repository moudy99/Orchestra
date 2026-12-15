# Phase 0 spike checklist

Four checks on the owner's own T3 Code 0.1.16 and a throwaway repository. They settle the design branches that the rest of Orchestra 2.0 depends on. Nothing here changes the product.

Run them in order. S1, S2 and S4 need no model run. S3 needs two short agent turns per provider.

Record every result in `specs/035-orchestration-library/progress.md`, in the results table at the end of this file, marked `observed` or `source inspection`. Do not record a result you did not see.

## Before you start

| Need | Check |
| --- | --- |
| T3 Code 0.1.16 installed and running | `"%USERPROFILE%\.t3\bin\t3.cmd" --version` prints `0.1.16` |
| A custom frontend built from this repository | `node extension/interface/build.mjs --t3 0.1.16` ends with the folder path |
| T3 Code set to use that frontend | View > Use Custom Frontend, paste the folder, Trust and Use |
| A throwaway git repository with one commit | `git -C <repo> log --oneline` shows one commit |
| A second window for the terminal | Steps below run commands next to the app |

Paths used below, replace them with yours:

- `%LOCALAPPDATA%\Orchestra\interface\0.1.16` is the built custom frontend.
- `%USERPROFILE%\.t3` is T3 Code's home.
- `<repo>` is the throwaway repository.

Delete `<repo>\orchestra-s3-probe.txt` and `%USERPROFILE%\.t3\workflows\orchestra-s3-probe.ts` when S3 is done.

## S1 · Can the built interface read a JSON file from its own folder without reloading?

This decides whether the interface reads the orchestration library from `/orchestra/library.json` (planned) or has to go through a workflow run instead.

1. Copy `spikes/phase-0/probe.json` to `%LOCALAPPDATA%\Orchestra\interface\0.1.16\orchestra\probe.json`.

   ```powershell
   $ui = "$env:LOCALAPPDATA\Orchestra\interface\0.1.16"
   New-Item -ItemType Directory -Force "$ui\orchestra" | Out-Null
   Copy-Item spikes\phase-0\probe.json "$ui\orchestra\probe.json"
   ```

2. In the T3 Code window with the custom frontend, open DevTools with `Ctrl+Shift+I`, choose Console, and run:

   ```js
   await (await fetch("/orchestra/probe.json", { cache: "no-store" })).json()
   ```

   Record the value. It must be `{ n: 1 }`.

3. Note the console's reload count, then rewrite the file and watch the window:

   ```powershell
   '{"n":2}' | Set-Content "$ui\orchestra\probe.json" -NoNewline
   ```

4. Wait 15 seconds. Record whether the window reloaded (the console is cleared, the thread list flickers, or DevTools shows a navigation). Then fetch again and record the value; it must be `{ n: 2 }`.

5. Repeat once with a file that is not `index.html`, to confirm only `index.html` triggers a reload: write `orchestra\probe2.json` and fetch it.

**Record:** the two fetched values, whether the window reloaded, and the T3 Code version.

**Decides:**
- Reads, no reload: the library is published to `interface/<host>/orchestra/library.json` and fetched from the app origin. Planned design, no change.
- Reloads or is refused: the fallback. `orchestra-lib publish` starts a read-only `orchestra-library` workflow that returns the snapshot as its result, and the interface reads the newest run through `workflows.get`. Phase 1's publish step and Phase 5's read step both change.

## S2 · Is the thread id known at the first send of a new thread?

This decides whether the call message can carry `threadId`, so the run links to the thread with `subject({ threadId })`.

1. Read the two source anchors:

   ```powershell
   git -C <t3code-checkout> show v0.1.16:apps/web/src/components/chat/ChatComposer.tsx | Select-String -Pattern "submitComposerDraft" -Context 0,40
   git -C <t3code-checkout> show v0.1.16:apps/web/src/hooks/useComposerSend.ts | Select-String -Pattern "bootstrap.createThread|activeThread.id" -Context 3,12
   ```

   If there is no local T3 Code checkout, the build script keeps one with `--work`:

   ```powershell
   node extension/interface/build.mjs --t3 0.1.16 --work "$env:TEMP\t3code-0116"
   ```

2. Record whether a draft thread's server `threadId` exists on the client before the send is dispatched, and where it comes from.

3. Prove it in the scratch build: add `console.log("composer target", composerDraftTarget, draftId)` immediately before the dispatch call in `submitComposerDraft`, rebuild the interface, and send one message in a brand new thread. Record what the console printed and whether it matches the thread id that T3 later shows in the URL or the thread list.

**Record:** the printed values, the thread's real id, and whether they match.

**Decides:**
- Known before the send: the call block carries `threadId`, and the workflow calls `subject({ threadId })`.
- Unknown before the send: the call block carries the ticket only. The thread agent records its own thread id if T3 exposes one to agents; otherwise the interface matches the run to the thread through the per-thread entry `orchestra:thread:<env>:<thread>` once the thread exists, using the run's `ticket:` tag. Phase 3's `subject` call and Phase 5's start step both change.

## S3 · Which runtime mode keeps a read-only agent from writing?

The compiler's `read-only` ceiling is a label. T3 starts an agent without a `runtimeMode` in the project's default mode, which can be `full-access`. This decides the one mode Phase 3 passes for every non-writer agent.

1. Copy the scratch workflow into T3 Code's workflow folder:

   ```powershell
   Copy-Item spikes\phase-0\s3-probe.ts "$env:USERPROFILE\.t3\workflows\orchestra-s3-probe.ts"
   ```

2. Confirm the workflow is registered:

   ```powershell
   & "$env:USERPROFILE\.t3\bin\t3.cmd" workflow list
   ```

   `orchestra-s3-probe` must appear.

3. Start it against the throwaway repository, once per provider you use, with both modes:

   ```powershell
   & "$env:USERPROFILE\.t3\bin\t3.cmd" workflow start orchestra-s3-probe --payload '{"project":"<repo>","modes":["approval-required","auto-accept-edits"]}'
   ```

   For the second provider, run the same command with a payload whose `modes` is the same list; the workflow starts one agent per mode for whichever provider the project's default is set to, so set the project's provider before each run.

4. In the run, open each `s3-record-<mode>` step and read its recorded line. Record `wrote` for each mode.

5. Run `git -C <repo> status --porcelain`. Record whether `orchestra-s3-probe.txt` exists after each mode, and whether an approval request appeared in the run panel.

6. Delete the probe file and repeat for the second mode, so each mode is measured from a clean tree.

**Record:** per provider and per mode: `wrote` from the agent, the real file state from `git status`, and whether an approval request showed in the run.

**Decides:**
- A mode blocks the write: Phase 3 passes that mode for every non-writer agent, and Settings says "Reads only".
- Neither mode blocks it: non-writers run in `approval-required` for that provider. Every write then waits for a person and shows in the run panel, and Settings says "Reads only, asks before any change". This is the only fallback.
- Provider-specific results are expected. Phase 3 keeps the choice behind one function, `readOnlyMode(provider)`, so a per-provider answer is a table entry, not a code change.

## S4 · Custom thread notices placement

This decides the two anchors Phase 5 uses: step notices in the timeline footer, the call divider inside the user message row.

1. In the scratch build's `apps/web/src/components/ChatView.tsx`, find `timelineFooter` (around line 3796) and render the probe there:

   ```tsx
   timelineFooter={<OrchestraProbeDivider label="Orchestra probe · footer" />}
   ```

2. In `apps/web/src/components/chat/TimelineUserMessageRow.tsx`, render the probe immediately before the unique anchor `{modelSwitch ? (`:

   ```tsx
   <OrchestraProbeDivider label="Orchestra probe · row" />
   {modelSwitch ? (
   ```

3. Copy `spikes/phase-0/s4-notices.tsx` next to `TimelineSystemDivider.tsx` as `OrchestraProbeDivider.tsx` and import it in both files.

4. Rebuild the interface, then check: both probes render in the intended places, they scroll with the thread, they stay put when you switch threads and come back, and neither one appears twice.

**Record:** a screenshot of each probe in place, and whether they survived a thread switch.

**Decides:**
- Both anchors render correctly: Phase 5 uses the footer for step notices and the user-message row for the call divider, as planned.
- One does not: record the anchor that does work and use it for both. The notice code is unchanged either way; only the two insertion points move.

## Results table

Copy this into `specs/035-orchestration-library/progress.md`, one row per check, and replace every `…` with what you saw.

| Check | Result | Evidence | Decision taken |
| --- | --- | --- | --- |
| S1 interface reads its own JSON | observed: … | fetched `{ n: … }`, reload: yes/no, T3 Code 0.1.16 | planned `/orchestra/library.json` / fallback workflow |
| S2 thread id at first send | observed: … | console printed `…`, thread id `…` | `subject({ threadId })` / match by ticket |
| S3 read-only mode per provider | observed: … | provider `…`, mode `…`, `wrote: …`, `git status: …` | mode `…` for non-writers / `approval-required` fallback |
| S4 notice anchors | observed: … | screenshot `…`, survived thread switch: yes/no | footer + user-message row / anchor `…` |

When the table is filled in, delete `%USERPROFILE%\.t3\workflows\orchestra-s3-probe.ts`, the probe files in the custom frontend, and the scratch build, then delete `spikes/phase-0/` in the same commit that records the results.
