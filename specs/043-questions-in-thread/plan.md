# Design · Questions in the thread, activity on the button and agent steps in the window (2.0.2)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Interface

- Patch P9 exports T3's `WorkflowQuestionCard` from `WorkflowRunFeed.tsx`. `OrchestraRunNotices` renders it for a notice whose key matches a pending question of the run. Other notices keep the divider, and agent approvals keep `AgentApproval`. The Answer action and the window it opened are gone.
- `runActivity(detail, waits)` returns `working`, `waiting` or nothing. `OrchestraSwitch` draws the dot and extends the tooltip.
- `currentNode` returns nothing unless the run is running or waiting.
- `runModels` falls back to the intake's role models when the library result cannot be read.
- Patches P10a to P10c add an optional `stepView` to `WorkflowRunFeed`, applied to the steps before T3 builds its timeline. The window passes `agentSteps`, which keeps `agent` steps and renames each with `agentStepName`. Thread links use the step's thread id, so renaming does not change them. Questions whose ask step is filtered out show above the list, as T3 already does for loose questions.
