# Evidence · The designer commands in the slash menu (3.0, part 7)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001, T002 | Tests. `npm run check`: 772 tests, 769 pass, 0 fail, 3 skipped. The patches apply to the T3 Code 0.1.16 source, where the anchor of P11 occurs once, and the interface type-checks there with 0 errors. Read in the T3 Code source: provider commands are listed only when `/` starts the message, picking one writes `/<name> ` into the composer, and no filter drops a command the provider did not report. Not observed: the list on screen. |
