# Evidence · The Orchestra menu, redesigned (3.0, part 6)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 to T003 | Tests. `npm run check`: 770 tests, 767 pass, 0 fail, 3 skipped. The interface type-checks against the T3 Code 0.1.16 source with 0 errors with the patches applied, which shows that `selectedInstanceId` and `selectedModel` are in scope where patch P2 is inserted. Not observed: the menu on screen. |
