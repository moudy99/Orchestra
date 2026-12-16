# Spec · Conducted runs in the Orchestra window (3.0, part 4)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The fourth part of Orchestra 3.0, after [direct questions](../046-direct-questions/spec.md).

## Why

Since 3.0 a run is conducted in the thread and is no longer a T3 workflow run. The Orchestra window listed T3 workflow runs, so it showed no history for conducted runs, and the Orchestra menu said "No run in this thread yet" while agents worked. The owner: "the workflow page not show the history of the work flow" and "in the dialog not show which agent is currenly run".

The owner also asked, when 3.0 was planned, that the notices and the question card Orchestra drew in the thread "should not exsist", and that the screen with a run's details and times stays.

## User stories

- **US1** · As the owner, the Runs tab lists every conducted run under its orchestration, newest first, with its state.
- **US2** · As the owner, a run's details show each agent in order with its model, when it started, how long it took, how it ended and what it returned, the questions I was asked, and the final report.
- **US3** · As the owner, the Orchestra menu in the composer names the agent that is working now in this thread's run, marks it in the lineup, and the button shows whether the run is working or waiting for me.
- **US4** · As the owner, the thread shows nothing drawn by Orchestra besides the divider of its call: T3 Code shows questions and approvals itself.

## Acceptance

1. After every `orchestra-run` command the run accepts, the run's view is written beside its journal and published to each built interface: one file per run and a list of the 50 newest runs.
2. A step of the view carries the agent's name and stop, its role, its model, the time it was issued and the time its result was recorded, its state, the thread of its subagent, and a short text of what it returned. A question carries the user's choice and reason.
3. A run that ended closes the steps nobody finished as stopped. A stopped run carries its reason. A completed run carries its report, branch and commit.
4. Before the first agent reports, the run is tied to its thread through the request, so the menu shows it from the first step.
5. The Runs tab lists conducted runs from the published list without T3's Labs workflows being on. Designer saves and runs made by 2.0 are still listed from T3 and shown with T3's own feed.
6. The menu's footer reads "<agent> is working", "The run waits for your answer", "Run completed", "Run stopped" or "No run in this thread yet". The lineup marks the working agents.
7. `OrchestraRunNotices`, `AgentApproval`, the automatic approval and the patches P8, P9 and P10 are removed. The interface type-checks against T3 Code 0.1.16.
8. `orchestra-run publish` publishes the stored views again, and the installer runs it after it builds the button, because a rebuild empties the interface folder.
9. A failure to publish never fails the command the conductor is waiting on.

## Limits

- The published files hold what agents returned and the final report, and T3 Code serves them with the interface like the library snapshot. Whoever can open the interface can read them.
- A published file damaged by hand can still break the window. A stored view that is damaged, or whose name does not match its ticket, is left out when publishing.

## Out of scope

- Runs conducted before this build have no stored view. One appears once any command runs on it, with the titles its subagent threads had.
- A run whose thread the user interrupted keeps its last state, because nothing tells the command. The details still show which agent was last issued, and Open thread leads to it.
- Stopping a run from the window. Stop it in its thread.
- The steps of a 2.0 run are shown with their raw names, since the patch that renamed them is gone.
- The README and the release.
