# Evidence · Conducted runs in the Orchestra window (3.0, part 4)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 to T004 | Tests. `npm run check`: 753 tests, 750 pass, 0 fail, 3 skipped. The interface type-checks against the T3 Code 0.1.16 source with 0 errors, with only patches P1 to P7 applied. |
| 2026-12-16 | T002 | Observed with a copy of the owner's data in a scratch folder. `orchestra-run start` on the finished run `orchestra-20261215-2330-9bd0` wrote `orchestra/runs.json` with one run tied to its thread and `orchestra/runs/<ticket>.json` with seven steps, each with its state, its duration and its model, the answered question with its reason, and the final report with its branch and commit. `orchestra-run publish` answered `ok`. |
