# Spec · The Orchestra button starts the conductor (3.0, part 2)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The second part of Orchestra 3.0. [Part 1](../044-thread-conductor/spec.md) built the conductor command and its instructions and proved them with a hand-sent call. This part makes the installed Orchestra button use them.

## Why

After part 1 the button still sent its call to `call.md`, which starts the 2.0 `orchestra` workflow beside the thread. The owner wants the run in the thread, so the button's call must reach the conductor, the installer must ship the conductor's command, and the 2.0 run workflow must stop being registered.

The live test of part 1 also showed two faults in the shared engine. The analyst offered to leave the change uncommitted, the owner accepted, and the run then looped because the engine requires a commit. The pause question still said a retry "counts only from the T3 Code app", which means nothing in the thread.

## User stories

- **US1** · As the owner, a message sent with the Orchestra switch on is conducted in that thread, with each agent a T3 subagent.
- **US2** · As the owner, installing 3.0 over 2.0.x leaves no 2.0 run workflow behind, and keeps my orchestrations, my request files and the Definitions save.
- **US3** · As the owner, the analyst never makes "leave it uncommitted" a requirement, so an approved run cannot contradict the engine.

## Acceptance

1. The interface build points the composer's call at `conduct.md` of the installed version. The designer call still points at `designer.md` beside it.
2. The package ships `conduct.md`, `orchestra-run.cmd` and `bin/orchestra-run.cjs`. It no longer ships `call.md`, `start-orchestra.cmd` or the 2.0 run engine under `lib`.
3. Installing this build does not write `orchestra.ts` to T3's workflows folder. Installing it over a 2.0.x build removes the `orchestra.ts` that build wrote, and still refuses one Orchestra did not write.
4. `orchestra-save` stays registered, so saving from Definitions and the designer works as in 2.0.
5. The interface build of an earlier version is not taken for this one: the button is rebuilt with the new call target.
6. The analyst's task says that Orchestra commits a change on its own branch and never pushes, that it must not ask whether to commit, and that it must never require the change to stay uncommitted.
7. The Retry choice of a paused run reads "Run this step again".
8. The installer refuses to install while an Orchestra workflow run is running, waiting or paused, because the 2.0 run workflow it removes could not finish that run.
9. When the install does not rebuild the button and an earlier build of it exists, the installer says that the earlier button no longer starts runs and names the command that rebuilds it.

## Out of scope

- Removing the thread notices, the question card, the approval buttons and the activity dot, and the new Orchestra window with run details from the journal. That is part 3. Until then the window's Runs tab lists only runs made by 2.0, and the Orchestra menu says "No run in this thread yet" while a run is conducted.
- A T3 Code window that was open during the install keeps the earlier button until it is reloaded.
- The 1.x `orchestra-full-team` workflow, `entry.md` and `start.cmd`, which are the way to start without the button. They are unchanged here. Whether 3.0 keeps, replaces or removes that path is the owner's decision before the release.
- The README and the release. That is part 4.
