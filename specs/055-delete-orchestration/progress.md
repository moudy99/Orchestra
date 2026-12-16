# Evidence · Delete an orchestration from the Orchestra window

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | Decision | Asked how the button should carry out the delete and whether 3.0.0 should wait for it, the owner chose "T3 terminal" and "Publish 3.0.0 now". |
| 2026-12-16 | T001 to T003 | Tests. `npm run check`: 778 tests, 0 fail. The generated command was run in Git Bash, PowerShell 7 and cmd.exe against a copy of the owner's library in a scratch folder: each archived `quick-fix`, the library was republished to an interface folder with its marker, and `archive full-team` was refused as `starter-protected`. |
| 2026-12-16 | Review | A review subagent checked the terminal calls against the T3 Code 0.1.16 source and found the input shapes, the unknown thread id, the working folder and the quoting sound. Resolved: an archived orchestration was still "chosen" in the menu, and a deleted default broke every thread without its own choice; an install folder with an accent or an apostrophe was refused; the terminal took the user's interactive shell, which the server's own script runner avoids; a thread on a remote environment would have run the command there; the terminal was closed the moment the library changed and was not closed when it could not be opened; a failed write waited 15 seconds; the detail view stayed selected after a delete. The order of the calls is now a function with a test. Not changed, and named as limits: the shell loads the user's profile, a stop between the change and its publication, and a shell left open by a reload. |
