# Full Team · Authoring library

[Workflow source](workflow.json) · [Portable template](../full-team.json) · [Decision rules](../../docs/FULL_TEAM.md)

Each role has its own definition, system prompt and ordered skills. The user is the only actor authorized to confirm requirements. Staff evaluates both gates. Skill instructions are role guidance and grant no permissions.

| Role | System prompt | Assigned skills |
| --- | --- | --- |
| [Requirements Analyst](agents/analyst/AGENT.md) | [Prompt](agents/analyst/SYSTEM.md) | [Discover scope](agents/analyst/skills/requirements-interview/SKILL.md) · [Write verifiable examples](agents/analyst/skills/acceptance-criteria/SKILL.md) |
| [Planner](agents/planner/AGENT.md) | [Prompt](agents/planner/SYSTEM.md) | [Trace the smallest change](agents/planner/skills/impact-map/SKILL.md) · [Plan a targeted repair](agents/planner/skills/correction-plan/SKILL.md) |
| [Implementer](agents/implementer/AGENT.md) | [Prompt](agents/implementer/SYSTEM.md) | [Implement a narrow change](agents/implementer/skills/test-first-change/SKILL.md) · [Prepare a reviewable revision](agents/implementer/skills/commit-handoff/SKILL.md) |
| [Code Reviewer](agents/reviewer/AGENT.md) | [Prompt](agents/reviewer/SYSTEM.md) | [Assess changed behavior](agents/reviewer/skills/behavioral-diff/SKILL.md) · [Recheck prior issues](agents/reviewer/skills/fix-verification/SKILL.md) |
| [Staff Engineer](agents/staff/AGENT.md) | [Prompt](agents/staff/SYSTEM.md) | [Score review comments](agents/staff/skills/review-scoring/SKILL.md) · [Validate reported bugs](agents/staff/skills/bug-triage/SKILL.md) |
| [Functional Tester](agents/functional/AGENT.md) | [Prompt](agents/functional/SYSTEM.md) | [Build a coverage matrix](agents/functional/skills/criterion-matrix/SKILL.md) · [Create reproducible defect reports](agents/functional/skills/reproduction/SKILL.md) |
| [UI and UX Tester](agents/ux/AGENT.md) | [Prompt](agents/ux/SYSTEM.md) | [Check interactive controls](agents/ux/skills/interaction-audit/SKILL.md) · [Exercise navigation and recovery](agents/ux/skills/navigation-recovery/SKILL.md) |
| [Regression Tester](agents/regression/AGENT.md) | [Prompt](agents/regression/SYSTEM.md) | [Compare base and head](agents/regression/skills/baseline-comparison/SKILL.md) · [Check adjacent behavior](agents/regression/skills/impact-regression/SKILL.md) |
| [Final Reporter](agents/reporter/AGENT.md) | [Prompt](agents/reporter/SYSTEM.md) | [Reconcile final evidence](agents/reporter/skills/evidence-reconciliation/SKILL.md) · [Write a useful handoff](agents/reporter/skills/release-summary/SKILL.md) |

## Editing the template

1. Edit a role's SYSTEM.md or its skill instructions. AGENT.md explains the contract for humans. Keep it aligned with workflow.json, which owns model bindings, permissions and routing.
2. To change assigned skills, update the ordered list in workflow.json. Each skill lives at `agents/<role>/skills/<skill>/SKILL.md`. The folder and frontmatter name must agree. Names use lowercase letters, digits and hyphens.
3. Run `npm run team:build` and inspect the diff in `templates/full-team.json`. The compiler embeds SYSTEM.md and the selected skill bodies into the portable v1 systemPrompt field. AGENT.md provides human documentation and is checked separately.
4. Run `npm run check` and `npm run demo`. Commit the source, generated template, tests and documentation together.

Changing a binding does not authorize a provider call. The offline simulator never sends a prompt. A future live adapter must report whether it supports real system messages.
