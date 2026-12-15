# Spec · Questions in the thread, activity on the button and agent steps in the window (2.0.2)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Found by the owner on 2.0.1. A patch release.

## Why

On 2.0.1, Orchestra's own questions, such as "Approve Orchestra requirements?", were only a notice in the main thread with an Answer button that opened the Orchestra window. A plain T3 thread shows its question in place, so the owner expected the same. The Orchestra button gave no sign that an agent was still working. In the window, a finished run still marked its last agent as "working now", the lineup could name the wrong models, and the step list showed every bookkeeping step (Git checks, clocks, confirmations) instead of the agents.

## User stories

- **US1** · As the owner, when the run asks me something, the question shows in the main thread with its choices, and I answer it there.
- **US2** · As the owner, the Orchestra button shows when an agent of the run is working, and when the run waits for me.
- **US3** · As the owner, the Orchestra window marks an agent as working only while the run is live, and names the models the run really used.
- **US4** · As the owner, the window's step list shows one row per agent step, named after the agent.

## Acceptance

1. A pending workflow question of the call's run renders as T3's own question card under the call message, with its choices, its reason field and its Open thread link. Answering it there answers the run.
2. The Orchestra switch shows a pulsing green dot while the thread's run is running, and an amber dot while the run or one of its agents waits for the person. The tooltip says which. No dot once the run ends.
3. The lineup marks no agent as working once the run has ended.
4. When T3 stores the library step result cut short, the lineup falls back to the models recorded in the intake.
5. The window's step list keeps only agent steps. Each row is named after its agent, with "round", "try" and "fallback" when the step is a repeat. Pending questions still show above the list.

## Out of scope

- Answering an agent's own question inline: the notice still opens the agent's thread, because T3 keeps that answer in its composer.
- A sidebar indicator. Waiting on the owner's screenshot of the icon they mean.
