# Spec · Any composer model can lead a run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the colour ring](../060-button-size/spec.md), released in 3.2.2. For 3.2.3.

## User story

The owner's composer model is GLM, an ACP agent. With Orchestra off it answers normally; with Orchestra on it replied that it cannot conduct. The thread showed why: its command tool runs `sh -c`, and `sh` was not on PATH, so it could neither read Orchestra's instructions outside the project nor run `orchestra-run`. Git for Windows installs `sh.exe` in its `bin` folder but puts only its `cmd` folder on PATH. Asked directly, GLM listed T3's `delegate_task` and `task_status`, so a shell is the only thing it lacks. The owner asked that this never happen again for anyone, and that the logo be bigger, because its three players were hard to see.

## Requirements

- FR-001 On Windows, when no folder of the saved PATH (machine and user) holds `sh.exe`, the installer finds Git's `bin` folder next to `git.exe` and asks to add it to the user PATH. `--yes` adds it without asking. Without a terminal and without `--yes` it does not change PATH and names the folder to add.
- FR-002 The folder is appended, so it never takes precedence over an existing tool. Every other entry keeps its text and order, and the value keeps its registry type; only empty entries are dropped. A failed read or write changes nothing. Windows is told that the environment changed, and a failed notice does not undo the change.
- FR-003 After adding it the installer says to restart T3 Code. Without Git it says to install Git for Windows. When declined or refused it names the folder to add by hand.
- FR-004 The installer records the folder it added, only when it was not already there, and uninstall removes only that folder. A damaged record is left alone.
- FR-005 The call's last line tells a model that cannot read Orchestra's instructions or run commands to say so, and how to fix it, instead of naming a model to switch to.
- FR-006 The logo is bigger in the composer button, the Orchestra menu, the Orchestra window, the How to add examples, the sidebar mark and the agent dividers.

## Acceptance

1. On a machine where only `Git\cmd` is on PATH, install adds `Git\bin` to the end of the user PATH and records it.
2. After T3 Code restarts, a run led by GLM reads `conduct.md` and starts its agents.
3. Uninstall removes the folder it added and nothing else.
4. T3's type check has no error in Orchestra's files.
