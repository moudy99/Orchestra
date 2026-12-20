# Evidence · Count every correction round

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md)

2026-12-20 · Started from main at 0f1f577 (3.5.1). The live fix-round run for spec 068 finished with one fix and one recheck, but its report writer noted that the correction record said `fixes: 0`.

## T001 · Offline

`tests/dev-squad.test.ts` checks `fixes` 0 for a clean run, and `"fixes":1` in the report brief and the result after one fix. The fix-round assertions fail on 3.5.1.

## Review

A local review subagent found nothing blocking. It confirmed that Full Team's loop count and the new count agree, that the memo replays deterministically so a 3.5.1 journal resumes on 3.5.2, and that the new test fails on 3.5.1. A retry now restores the count like the other memo fields, and a Dev Squad fix round in a folder outside Git is tested too. Two writers in a row in a custom graph each count, as FR-001 states, because both receive the accepted issues.
