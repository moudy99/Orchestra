# Evidence · The analyst's questions are asked directly (3.0, part 3)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 to T003 | Tests. `npm run check`: 760 tests, 757 pass, 0 fail, 3 skipped. The interface type-checks against the T3 Code 0.1.16 source with 0 errors. |
| 2026-12-16 | Review | A review subagent read the change and probed it. It found no defect in the human step, the replay or the conductor. Fixed from its report: two lines of the window and the analyst's brief that still promised an approval, a test file whose leftover `approve` answers were consumed by a later question, and two sentences of `conduct.md` that told the thread to show the choices or ask for a reason on the questions path. It also probed a journal from `3.0.0-dev.1`: the replay does not break, and the limit is recorded in the spec. |
