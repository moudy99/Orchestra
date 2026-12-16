# Evidence · The designer commands in the slash menu (3.0, part 7)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001, T002 | Tests. `npm run check`: 772 tests, 769 pass, 0 fail, 3 skipped. The patches apply to the T3 Code 0.1.16 source, where the anchor of P11 occurs once, and the interface type-checks there with 0 errors. Read in the T3 Code source: provider commands are listed only when `/` starts the message, picking one writes `/<name> ` into the composer, and no filter drops a command the provider did not report. Not observed: the list on screen. |
| 2026-12-16 | Review | A review subagent followed the two commands through the T3 Code source, from the list to the row, the pick and the send, applied the patches twice to the untouched files and changed the code to see which tests notice. No functional defect. Fixed: no test pinned that P11 and the import are in the patch table, and the spec did not say that a provider skill of the same name hides a command. Not changed: building over a work folder patched by an earlier build adds a second import line, which the installer never does because it clones afresh. `npm run check` after the fixes: 772 tests, 769 pass, 0 fail, 3 skipped. |
| 2026-12-16 | T004 | PR #114 passed verify on Windows and Ubuntu and the scope check, and was merged by rebase. `3.0.0-dev.7` was installed on the owner's machine and the interface marker lists P11. The owner then ran both commands and reported what spec 051 fixes. Not confirmed by the owner: that the two commands show in the `/` list. |
