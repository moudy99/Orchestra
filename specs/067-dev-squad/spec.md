# Spec · Dev Squad, a three-agent default team

[Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

As a T3 Code user, I want a small built-in team that plans once, builds right away and reviews against the plan, so everyday changes are fast and cheap.

- FR-001 Setup installs Dev Squad beside Full Team as a protected built-in. A user orchestration that already holds its id or name, or a missing document, never blocks seeding Full Team.
- FR-002 Walter White (Planner) does the analysis and the plan in one agent. He asks only decisions the code cannot settle and writes the complete plan as the run's requirements.
- FR-003 The user always sees the plan and chooses Approve, Change or Stop, even when Walter has no open questions. Change returns to Walter's thread. No writer runs before approval.
- FR-004 Jesse Pinkman (Implementer) starts right after approval with the approved plan and Walter's code observations.
- FR-005 Gus Fring (Code Reviewer) reviews against the saved plan with the base commit or Jesse's change summary. Findings get one fix by Jesse and one recheck by Gus, then Gus writes the final report and the run completes.
- FR-006 The Orchestra button picks Dev Squad when no default was chosen. A default that is not in the library falls back to Full Team. Full Team's nicknames stay on Full Team.

## Acceptance

1. Seed twice into an empty library and find Dev Squad and Full Team, both protected. Seed with an unreadable Dev Squad document and find Full Team alone.
2. Run Dev Squad with a clean review and see one plan question with Approve, Change and Stop, followed by plan, implement, review and report.
3. Run it with findings on both reviews and see one fix, one recheck, the findings in the fix brief and a completed run.
4. Ask for changes and see the second plan in Walter's thread before any writer.
5. A human step accepts `confirm`, and a score review refuses it.
