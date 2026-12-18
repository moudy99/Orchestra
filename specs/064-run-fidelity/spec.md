# Spec · The run keeps every agent's output

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [every agent stays in the thread](../062-agent-history/spec.md), released in 3.2.4. For 3.3.0.

## User story

A review of the 3.x conductor on 2026-12-18 found that a correction round gave the planner and the implementer only issue IDs such as `R1`, that the user's ruling on inconclusive bugs showed only `### functional:BUG-1`, that the Runs screen showed one text field per step cut at 6,000 characters and nothing at all for a reviewer, that time spent on retried attempts never counted toward the run's time limit, and that a final answer followed by prose containing `{}` failed the step. The owner wants each agent to get the full output of the agents before it, the full history of a run in the Orchestra window, and the limits enforced, without changing a first pass or adding tokens outside correction rounds.

## Requirements

- FR-001 In a correction round the planner and the implementer receive every accepted issue in full: a finding's title, evidence and location, or a bug's title, reproduction and evidence, with the score or ruling that accepted it. A first pass is unchanged.
- FR-002 Testers keep each bug's content with its owned ID, so the bug validator and later testers see it.
- FR-003 The question on inconclusive bugs shows each bug's title, reproduction, evidence and why the validator could not decide.
- FR-004 Each published run has a companion file with every agent step's task and its full result. The Runs screen loads it only when a step is expanded, so polling stays as light as before.
- FR-005 The time of every attempt of a step counts toward the run's time limit, and a step that would be tried a sixth time stops the run with "retry limit".
- FR-006 The judge accepts the last top-level JSON object in the agent's final message that matches the required shape, finds objects by matching braces outside strings, and accepts raw line breaks inside strings.

## Acceptance

1. With the starter Full Team, a finding scored 9 reaches `n-plan-2` and `n-implement-2` with its title, evidence, location, score and reason, and `n-plan-1` still shows "(none)".
2. An inconclusive bug ruled valid reaches the next planner with its reproduction, and the ruling question shows it.
3. A step held five times stops the run after the third question with "retry limit".
4. Retried analyst attempts of 100 minutes each stop the run with "run time limit".
5. A final message of the result followed by "I returned {} ..." is accepted as done.
6. Expanding a step in the Runs screen shows its task and every field of its result, a reviewer's empty findings included.

## Limit

T3 Code 0.1.16's `delegate_task` has no time limit for a child (`timeoutMs` applies only to `wait`, at most 45 seconds, and does not cancel), so a step that runs past `stepMinutes` is not stopped. An answer relayed by the conductor still cannot be told apart from one the user gave.
