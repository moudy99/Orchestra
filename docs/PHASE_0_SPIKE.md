# Phase 0 spike checklist

**Done · 2026-12-15** · The results are in [spec 035's progress](../specs/035-orchestration-library/progress.md#phase-0-results). The probe files under `spikes/phase-0/` were removed with them; run again from that commit's parent if a new T3 Code version needs it.

Four checks on the owner's own T3 Code 0.1.16 and a throwaway repository. They settle the design branches that the rest of Orchestra 2.0 depends on. Nothing here changes the product.

Run them in order. S1, S2 and S4 need no model run. S3 needs one short agent turn per provider and mode.

Record every result in `specs/035-orchestration-library/progress.md`, in the results table at the end of this file, marked `observed` or `source inspection`. Do not record a result you did not see.

## Before you start

| Need                                       | Check                                                                                              |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| T3 Code 0.1.16 installed and running       | `"%USERPROFILE%\.t3\bin\t3.cmd" --version` prints `0.1.16`                                         |
| A custom frontend for that version         | `"%LOCALAPPDATA%\Orchestra\interface\0.1.16"` exists, or you build one with `--out` as shown below |
| T3 Code set to use that frontend           | View > Use Custom Frontend, paste the folder, Trust and Use                                        |
| A throwaway git repository with one commit | `git -C <repo> log --oneline` shows one commit                                                     |
| A terminal window next to the app          | Every step below is a command plus something to look at in the app                                 |

Paths used below, replace them with yours:

- `%LOCALAPPDATA%\Orchestra\interface\0.1.16` is the installed custom frontend.
- `%USERPROFILE%\.t3` is T3 Code's home.
- `<repo>` is the throwaway repository.
- `<checkout>` is this repository's folder.

`build.mjs` resolves its root three levels up from `extension/interface`, so without `--out` it writes beside the repository, not into `%LOCALAPPDATA%`, which is where T3 Code reads from. Pass `--out` on every build, and always pass the same `--work` so one checkout serves every step:

```powershell
node extension\interface\build.mjs --t3 0.1.16 --work "$env:TEMP\t3code-0116" --out "$env:TEMP\ui-0116"
```

Every step below that reads or edits T3 Code source uses that same checkout at `$env:TEMP\t3code-0116`, and every rebuild repeats the whole command with its own `--out`.

When a check is done with a scratch build, switch back with View > Use Custom Frontend and pick the folder you actually use, or View > Restore Bundled Frontend.

## S1 · Can the built interface read a JSON file from its own folder without reloading?

This decides whether the interface reads the orchestration library from `/orchestra/library.json` (planned) or has to go through a workflow run instead. It needs no scratch build: the frontend you already use is enough.

1. Copy the probe file into the frontend T3 Code is serving:

   ```powershell
   $ui = "$env:LOCALAPPDATA\Orchestra\interface\0.1.16"
   New-Item -ItemType Directory -Force "$ui\orchestra" | Out-Null
   Copy-Item spikes\phase-0\probe.json "$ui\orchestra\probe.json"
   ```

   If you are serving a build from somewhere else, use that folder instead. The point is to write next to the `index.html` that T3 is showing.

2. In the T3 Code window with that frontend, open DevTools with `Ctrl+Shift+I`, choose Console, and run:

   ```js
   await (await fetch("/orchestra/probe.json", { cache: "no-store" })).json();
   ```

   Record the value. It must be `{ n: 1 }`.

3. Note the console's state, then rewrite the file and watch the window:

   ```powershell
   '{"n":2}' | Set-Content "$ui\orchestra\probe.json" -NoNewline
   ```

4. Wait 15 seconds. Record whether the window reloaded (the console clears, the thread list flickers, DevTools shows a navigation). Fetch again and record the value; it must be `{ n: 2 }`.

5. Repeat once with a second file, `orchestra\probe2.json`, to confirm that only `index.html` triggers a reload.

**Record:** the two fetched values, whether the window reloaded, and the T3 Code version.

**Decides:**

- Reads, no reload: the library is published to `interface/<host>/orchestra/library.json` and fetched from the app origin. Planned design, no change.
- Reloads or is refused: the fallback. `orchestra-lib publish` starts a read-only `orchestra-library` workflow that returns the snapshot as its result, and the interface reads the newest run through `workflows.get`. Phase 1's publish step and Phase 5's read step both change.

## S2 · Is the thread id known at the first send of a new thread?

This decides whether the call message can carry `threadId`, so the run links to the thread with `subject({ threadId })`.

1. Read the two source anchors at tag `v0.1.16`:

   ```powershell
   git -C "$env:TEMP\t3code-0116" show v0.1.16:apps/web/src/components/chat/composerSubmission.ts | Select-String -Pattern "submitComposerDraft" -Context 0,40
   git -C "$env:TEMP\t3code-0116" show v0.1.16:apps/web/src/components/chat/ChatComposer.tsx | Select-String -Pattern "submitComposerDraft" -Context 6,6
   ```

   `submitComposerDraft` lives in `apps/web/src/components/chat/composerSubmission.ts`, and `ChatComposer.tsx` calls it around line 2738. If that checkout does not exist yet, run the build command above once with `--work "$env:TEMP\t3code-0116"`; it clones the tag before it builds.

2. Record whether a draft thread's server `threadId` exists on the client before the send is dispatched, and where it comes from.

3. Prove it in a scratch build: add `console.log("composer target", composerDraftTarget, draftId)` immediately before the dispatch call in `submitComposerDraft`, then rebuild with the full command and its own output folder:

   ```powershell
   node extension\interface\build.mjs --t3 0.1.16 --work "$env:TEMP\t3code-0116" --out "$env:TEMP\ui-s2"
   ```

   Switch T3 Code to that folder and send one message in a brand new thread. Record what the console printed and whether it matches the thread id T3 later shows for that thread.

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

2. Check that T3 Code has registered it: open the Workflows page in the app and look for `orchestra-s3-probe`. `t3 workflow list` lists runs, not registered workflows, so it cannot answer this before the first run.

3. Start it once, covering every provider you use and every candidate mode. Each provider and mode gets its own file, so the tree is clean for each one:

   ```powershell
   $payload = @{
     project = '<repo>'
     modes = @('approval-required','auto-accept-edits','auto')
     models = @(
       @{ instanceId = '<provider-a>'; model = '<model-a>' },
       @{ instanceId = '<provider-b>'; model = '<model-b>' }
     )
   } | ConvertTo-Json -Compress -Depth 4
   & "$env:USERPROFILE\.t3\bin\t3.cmd" workflow start orchestra-s3-probe --key s3-1 --input ($payload -replace '"','\"')
   ```

   Build the payload with `ConvertTo-Json` and escape its quotes: a single-quoted JSON argument passed to the `.cmd` shim loses its double quotes and keeps the backslashes in a Windows path unescaped, so the server receives something that is not JSON. The escaped form is what `extension/start.cmd` sends. `--key` is required and names the run. `--input` carries the payload; there is no `--payload` flag. An unknown workflow name is reported by the start command itself.

4. Open the run. For each provider and mode, open its `s3-record-…` step and read the recorded line.

5. **When an approval request appears, deny it**, and record that it appeared. Approving lets the write through, which would make a mode that really blocks writes look like it does not.

6. After the run, check the tree per file and record what you see:

   ```powershell
   git -C <repo> status --porcelain
   ```

   Each provider and mode has its own file, `orchestra-s3-probe-<instanceId>-<mode>.txt`, so one provider's write cannot be mistaken for another's. Record which files exist, and delete any that appeared before the next run.

**Record:** per provider and per mode: `wrote` from the agent, whether the file exists from `git status`, and whether an approval request appeared and was denied.

**Decides:**

- A mode blocks the write: Phase 3 passes that mode for every non-writer agent, and Settings says "Reads only".
- None blocks it: non-writers run in `approval-required` for that provider. Every write then waits for a person, the request shows in the run panel, and Settings says "Reads only, asks before any change". This is the only fallback.
- Provider-specific results are expected. Phase 3 keeps the choice behind one table, `readOnlyModes` in `src/adapters/t3/kinds/mode.ts`, so a per-provider answer is a table entry, not a code change.

## S4 · Custom thread notices placement

This decides the two anchors Phase 5 uses: step notices in the timeline footer, the call divider inside the user message row.

1. Copy the probe component next to the divider it wraps:

   ```powershell
   Copy-Item spikes\phase-0\s4-notices.tsx "$env:TEMP\t3code-0116\apps\web\src\components\chat\OrchestraProbeDivider.tsx"
   ```

   Its import is `./TimelineSystemDivider`, because it sits in the same folder.

2. In `apps/web/src/components/ChatView.tsx`, `timelineFooter` is a local `const` passed as `footer={timelineFooter}`, not a prop. Change the const itself:

   ```tsx
   const timelineFooter = <OrchestraProbeDivider label="Orchestra probe · footer" />;
   ```

3. In `apps/web/src/components/chat/TimelineUserMessageRow.tsx`, render the probe immediately before the unique anchor `{modelSwitch ? (`:

   ```tsx
   <OrchestraProbeDivider label="Orchestra probe · row" />
   {modelSwitch ? (
   ```

4. Import `OrchestraProbeDivider` in both files, then rebuild with the full command and its own output folder:

   ```powershell
   node extension\interface\build.mjs --t3 0.1.16 --work "$env:TEMP\t3code-0116" --out "$env:TEMP\ui-s4"
   ```

   Switch T3 Code to that folder, and check: both probes render in the intended places, they scroll with the thread, they stay put when you switch threads and come back, and neither appears twice.

**Record:** a screenshot of each probe in place, and whether they survived a thread switch.

**Decides:**

- Both anchors render correctly: Phase 5 uses the footer for step notices and the user-message row for the call divider, as planned.
- One does not: record the anchor that does work and use it for both. The notice code is unchanged either way; only the two insertion points move.

## Results table

Copy this into `specs/035-orchestration-library/progress.md`, one row per check, and replace every `…` with what you saw.

| Check                           | Result      | Evidence                                                                            | Decision taken                                          |
| ------------------------------- | ----------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- |
| S1 interface reads its own JSON | observed: … | fetched `{ n: … }`, reload: yes/no, T3 Code 0.1.16                                  | planned `/orchestra/library.json` / fallback workflow   |
| S2 thread id at first send      | observed: … | console printed `…`, thread id `…`                                                  | `subject({ threadId })` / match by ticket               |
| S3 read-only mode per provider  | observed: … | provider `…`, mode `…`, `wrote: …`, file on disk: yes/no, approval appeared: yes/no | mode `…` for non-writers / `approval-required` fallback |
| S4 notice anchors               | observed: … | screenshot `…`, survived thread switch: yes/no                                      | footer + user-message row / anchor `…`                  |

When the table is filled in, delete `%USERPROFILE%\.t3\workflows\orchestra-s3-probe.ts`, the probe files in the custom frontend, the scratch builds under `%TEMP%`, and `spikes/phase-0/` in the same commit that records the results.
