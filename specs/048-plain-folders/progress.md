# Evidence · Runs in a folder without Git (3.0, part 5)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

| Date | Step | What was verified and how |
| --- | --- | --- |
| 2026-12-16 | T001 to T003 | Tests. `npm run check`: 766 tests, 763 pass, 0 fail, 3 skipped. Every test that existed before runs with a base and passes unchanged. |
| 2026-12-16 | Review | A review subagent compared 12 scenarios with a base against the parent commit and found every brief, journal key and result identical. Fixed: any Git failure in a real repository started a folder run, so a folder now counts as outside Git only when no `.git` is found in it or its parents; `conduct.md` read the missing branch instead of the missing base; the reporter and later reviewers did not see every file the writer named; "report head as none" could be answered with a null; the engine's `change-1` label reached agents. Added tests for a correction round, a failed writer, the validator and the conducted run outside Git. |
