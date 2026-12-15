# Spec · Conduct a run from the thread (3.0, part 1)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The first part of Orchestra 3.0. The owner asked for it after using 2.0.2.

## Why

In 2.0 a run is a T3 Labs workflow beside the thread. The thread's turn ends as soon as the run starts, so the sidebar marks the conversation done while agents still work. Questions and approvals belong to the workflow, so Orchestra had to draw its own notices, question card and approval buttons in the thread, and they never behaved like T3's own.

The owner wants the run to live in the thread. The main thread is the conductor. Each step is a T3 subagent on the step's model, with the role's prompt, the request and the earlier results. T3 then shows working state, questions and approvals itself, and Orchestra's own copies can go.

The owner chose that an Orchestra command, not the main thread's model, decides the next step. The route, the retry limits and the Git checks stay enforced in code.

## User stories

- **US1** · As the owner, a run started from a thread stays in that thread: the thread works until the run ends, and every agent is one of its subagents.
- **US2** · As the owner, each agent runs on the model its definition or my pick names, and Orchestra refuses a result from any other agent.
- **US3** · As the owner, the route, the correction limits, the scope approval and the Git checks behave as in 2.0.
- **US4** · As the owner, when the run needs my decision, the thread asks me the way T3 asks any question.

## Acceptance

1. `orchestra-run start <ticket>` reads the request file and answers with the next instructions as JSON: `delegate` (step, title, task, target model, mode) or `ask` (step, title, body, choices). Starting the same ticket again returns where the run is.
2. `orchestra-run submit <ticket> <step> --thread <id>` reads the subagent's thread from T3 itself. It accepts the result only when the thread is a subagent of the run's thread, has finished, ran on the step's provider and model, and was not used for another step. The result must be the JSON the step asked for.
3. A result that is missing or malformed, an agent reported as failed, a read-only agent that changed the folder, and a writer whose commit does not verify all pause the run with a Retry or Stop question, as in 2.0.
4. `orchestra-run answer <ticket> <step> <choice>` accepts only an offered choice, and a reason where the choice needs one.
5. A `follow-thread` orchestration in an `auto` or `full-access` thread is approved without a question. Every other scope approval is asked.
6. Parallel agents are issued together, and the run goes on when all are in.
7. The run is a journal file. Each command replays the unchanged 2.0 engine over it, so a restart of T3 or of the thread loses nothing.
8. `conduct.md` tells the thread agent how to conduct: start each agent with T3's `delegate_task`, hand the thread id back, ask the user with its normal question tool, and never do an agent's work.

## Out of scope

- Sending the composer's Orchestra call to `conduct.md`, and shipping the command with the installer. That is part 2.
- Removing the workflow notices, the question card and the approval buttons, and the new Orchestra window. That is part 3.
- Continuing an agent's own thread on a later visit. A later visit starts a new subagent with the same model and the full inputs.
