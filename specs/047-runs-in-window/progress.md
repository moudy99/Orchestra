# Evidence · Conducted runs in the Orchestra window (3.0, part 4)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 to T004 | Tests. `npm run check`: 753 tests, 750 pass, 0 fail, 3 skipped. The interface type-checks against the T3 Code 0.1.16 source with 0 errors, with only patches P1 to P7 applied. |
| 2026-12-16 | T002 | Observed with a copy of the owner's data in a scratch folder. `orchestra-run start` on the finished run `orchestra-20261215-2330-9bd0` wrote `orchestra/runs.json` with one run tied to its thread and `orchestra/runs/<ticket>.json` with seven steps, each with its state, its duration and its model, the answered question with its reason, and the final report with its branch and commit. `orchestra-run publish` answered `ok`. |
| 2026-12-16 | Review | A review subagent read the change and probed it in a scratch folder. Fixed: the link check never looked at a folder two levels down, so a redirected `orchestra/runs` was written to; a stored view's ticket was trusted as a file name; one damaged view stopped all publishing; a listed run with no file never opened; a finished run's end time moved with every command; a completed run without a report hid its branch and commit; publishing took no shared lock and removed another command's draft file. Added `tests/conduct-publish.test.ts`. Left as limits in the spec: the published files are readable by whoever can open the interface, and a hand-damaged published file. After the fixes `npm run check`: 758 tests, 755 pass, 0 fail, 3 skipped, and the interface type-checks with 0 errors. |
| 2026-12-16 | T006 | PR #101 passed verify on Windows and Ubuntu and the scope check, and was merged by rebase. |
