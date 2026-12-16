# Spec · Examples in the How to add tab

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the delete button](../055-delete-orchestration/spec.md). Planned for 3.1.0.

## Why

The How to add tab gave one sentence as an example. The owner, on 2026-12-16: "in the tab of the how to add .. to show nice examlple of promt that make 4 agents each one with its role and mode ( how it should write in nice styler like 1- 2- 3- 4- ) under it screen of the result that will be out so the user can understand how to use .. and also one for how to edit orch to edit skills role systme prom or anything".

Later the same day: "update the page you can inside it add two tap one for adding and one for eding .. make i nice syle with animated also .. + update the dialog of orch it self make it nice style and animated also".

## User stories

- **US1** · As a user, I copy a numbered prompt for a team of 4 and see what the menu shows after Save.
- **US2** · As a user, I copy a numbered `/edit-orch` prompt that changes a model, a role, a system prompt and a skill, and see the result.
- **US3** · As a user, I switch between creating and changing an orchestration in two tabs, and the Orchestra window opens and changes tabs with motion.

## Acceptance

1. The tab shows an `/add-orch` prompt with four numbered lines, one per agent: its person name, its role, its model and what it may do, then the route and the loop. A Copy button copies it.
2. Under it the tab shows the result as the Orchestra menu draws it, with the menu's own route strip and team list: four agents named `<person> (<role>)`, each with its permission and its model. It is marked as an example.
3. The tab shows an `/edit-orch` prompt with four numbered changes: a model, a role with a new system prompt, a new skill and a loop's limit, with a Copy button, what an edit can change, and the result with the two changed agents.
4. The designer's instructions say how to change an agent's system prompt and skills, so that the edit example works.
5. A test keeps the shown result in step with the prompt text.
6. The tab has two tabs, Create one and Change one, each with its own four steps and its example. The tabs follow the arrow, Home and End keys.
7. The Orchestra window opens with a scale and rise, its tabs carry icons and a sliding indicator, and a new panel fades and rises in. Steps and prompt lines come in one after another. On a phone the window's tabs show their icons only. When the system asks for reduced motion nothing moves; the window only fades.

## Limits

- The result is drawn from fixed data. The add example's result is what the designer produced for that prompt on 2026-12-16. The edit example's result is what the designer proposed for that prompt against the saved `bug-squad` on 2026-12-16.
- A model shows by its name only when T3 Code reports that model. Otherwise the badge shows its id.

## Out of scope

- A live preview of the user's own prompt.
