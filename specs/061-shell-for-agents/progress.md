# Evidence · Any composer model can lead a run

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Task | Evidence |
| --- | --- | --- |
| 2026-12-17 | T001 | The owner's GLM thread `Create Three Dummy JSON Files`: its Read tool refused `conduct.md` with "path must remain inside the session workspace" and its commands failed with `spawn sh ENOENT`. Asked in a new thread, GLM listed `delegate_task` and `task_status` and said `run_command` uses `sh -c`. Observed in T3. |
| 2026-12-17 | T001 | `C:\Program Files\Git\bin\sh.exe` exists; only `Git\cmd` was on the saved PATH. Run with the owner's approval, `shellState` reported `missing` with `C:\Program Files\Git\bin`, `addShellFolder` appended it to the user `Path`, kept its type `String` and every other entry, wrote `shell-path.json`, and `shellState` then reported `ready`. A backup of the value was kept. Observed on the owner's machine. |
| 2026-12-17 | T005 | A review subagent found that a failed PowerShell read could write back a PATH holding only Git's folder, that Windows PowerShell's console code page garbled non-ASCII entries, that a failed broadcast reported a failed change, that the record could claim a folder the user had added, that a damaged record stopped uninstall, and that a missing terminal changed PATH without `--yes`. All fixed. The owner's PATH is ASCII only and matched the backup with one folder appended. After the fixes, reading the owner's PATH with the folder already there wrote nothing and no record. |
| 2026-12-17 | T004 | `3.2.3-dev.1` packaged, installed and built with exit 0, and T3's type check has no error in Orchestra's files. Its check stopped on Prettier formatting in the three new or changed setup files; after formatting, `npm run check`: 797 pass, 0 fail. Not observed: the bigger logo in the T3 window. |
| 2026-12-17 | T007 | At the owner's request the GitHub and npm READMEs were cut to install, use, commands and limits, with the logo at 220 px from `docs/assets/orchestra-logo.svg` (npm loads it through jsDelivr from `main`). `check-docs` passes and the logo rendered in Chromium. Not observed: the npm page before 3.2.3 is published. |
