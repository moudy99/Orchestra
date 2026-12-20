# Spec · Count every correction round

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a T3 Code user, I want the final report and the run result to say how many correction rounds ran, so a Dev Squad fix is never reported as no fix.

- FR-001 A writer step that runs while accepted issues are pending and commits, or changes files in a plain folder, counts as one correction round.
- FR-002 The report writer's `Correction rounds` input and the run result's `fixes` give the larger of that count and the engine's loop count.
- FR-003 The engine's correction limits are unchanged.

## Acceptance

1. A Dev Squad run with one fix and one recheck reports `"fixes":1` to the report writer and in its result.
2. A Dev Squad run with a clean review reports 0.
