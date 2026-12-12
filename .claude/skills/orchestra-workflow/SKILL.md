---
name: orchestra-workflow
description: Change the Full Team template, agent prompts, report contracts, model fallback selection, routing, retry budgets or simulation in Orchestra.
---

Read templates/full-team/README.md, templates/full-team/workflow.json and docs/FULL_TEAM.md. Edit the authoring sources, then run npm run team:build. Do not manually edit generated templates/full-team.json. Trace the affected route through src/adapters/template.ts, src/domain/decisions.ts, src/application/replay.ts and tests/full-team.test.ts.

- Keep agent text separate from routing. Reject malformed results and require exact decision coverage against the current revision. Human approval is bound to a draft.
- Only scores above five return to planning. Every valid bug does. All edits need a new review and a complete fresh tester set. Keep counters monotonic across resume and fallback.
- Treat quota failures differently from denied permissions or uncertain writes. Never duplicate an edit to try another model.
- Add a failing boundary test and a happy path. Run npm run check and npm run demo. For persisted changes, define migration and replay behavior before changing versioned shapes. Keep the original template readable by existing runs.
