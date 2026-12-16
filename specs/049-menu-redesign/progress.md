# Evidence · The Orchestra menu, redesigned (3.0, part 6)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 to T003 | Tests. `npm run check`: 770 tests, 767 pass, 0 fail, 3 skipped. The interface type-checks against the T3 Code 0.1.16 source with 0 errors with the patches applied, which shows that `selectedInstanceId` and `selectedModel` are in scope where patch P2 is inserted. Not observed: the menu on screen. |
| 2026-12-16 | Review | A review subagent read the change against the T3 Code source and probed the logic. Fixed: a step whose agent failed showed as done once its pause question was answered; a pause question on a second visit could be matched to a step named like `review-2`; parallel agents repeated the step name and showed one model for all; the waiting and working marks differed only by colour under reduced motion; the card had no pointer cursor; the row for the thread showed an empty badge when no provider is available; the card could show a finished state above stale details. Left as limits in the spec: a stop at a step with no agent, and the short delay between the state and the details. Not changed: rebuilding the interface over an already patched work folder inserts the button twice, which the installer never does because it clones afresh. After the fixes `npm run check`: 771 tests, 768 pass, 0 fail, 3 skipped, and the interface type-checks with 0 errors. |
| 2026-12-16 | T005 | PR #113 passed verify on Windows and Ubuntu and the scope check, and was merged by rebase. `3.0.0-dev.6` is installed on the owner's machine and the built interface holds the new menu. Not observed: the menu on screen. |
