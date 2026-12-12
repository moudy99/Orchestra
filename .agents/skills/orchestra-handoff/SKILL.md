---
name: orchestra-handoff
description: Resume, transfer or close an Orchestra development milestone across Codex and Claude. Use for project handoffs and progress reconciliation.
---

Read docs/HANDOFF.md, the active specs/<id>/tasks.md, AGENTS.md and the relevant section of docs/FULL_PLAN.md. Read the worktree status and last commits before treating a checked item as complete.

1. Match the selected task to a requirement and an observable result. Keep tested behavior, proposals and open questions separate.
2. Select that feature with SPECIFY_FEATURE_DIRECTORY. Do not regenerate an existing plan just to resume it.
3. Run the task's verification and npm run check. Keep an unavailable host test explicitly unverified. Record the host version, setup, exact command and observed result without personal paths.
4. Update the task checkbox and handoff together. Include unfinished edits, risks, next task ID and a concrete first command. Never infer permission to publish, install, change channels or spend credits from a handoff.
