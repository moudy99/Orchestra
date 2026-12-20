# Spec · Lean handoffs between agents

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a T3 Code user, I want each agent to get what it needs once, so runs use fewer tokens and the agents stay consistent with the approved plan.

- FR-001 A step that already receives the approved requirements never gets the same text again through a wired requirements report. Only the implementer keeps the planner's code observations from that report.
- FR-002 During a correction, the implementer gets each accepted finding once.
- FR-003 In a Git run, a `task` step whose role raised the pending findings is told after the fix to check that the commits since them resolve each one and break nothing else, and receives that commit range. Another role reviews the whole change.
- FR-004 The orchestration designer starts small teams from Dev Squad and advises designs that use few tokens and consistent handoffs.
- FR-005 Setup reads the T3 Code version even when the CLI prints color codes, for example with `FORCE_COLOR` set.

## Acceptance

1. A Dev Squad run with one correction shows the plan once in every brief after approval, Walter's code map only in Jesse's brief and the finding once in the fix brief.
2. The recheck brief names the range from the reviewed head to the fix head, and the first review does not.
3. `doctor` with `FORCE_COLOR=1` and a T3 CLI that colors its version still reads the version.
