# Spec · The menu shows only the team

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [every agent stays in the thread](../062-agent-history/spec.md), released in 3.2.4. For 3.3.1, after 3.3.0.

## User story

The owner found the Orchestra menu's look not good during a live Eva Team run. The run row had a blue outline and a green tint, the steps were chips cut off behind a small scrollbar, the working agent was shown three times in green, and a fixed team list left empty space. Over an Orchestra run (stopped before planning) and several rounds of drawn options, the owner chose a vertical list. On the first dev build the list showed every step of the route, and the owner corrected it: the menu shows only the orchestration's agents, three for Eva Team, marks the one working now, and lines their models up in one column. The owner wants it simple, and wants the logo in the Orchestra window to play when the window opens.

## Requirements

- FR-001 The menu lists the chosen orchestration's agents, one per line, joined by a thin vertical line. Each line has a marker, the agent's name and role and, in a column of fixed width, its model, so every model logo starts at the same place.
- FR-002 While a run is live, the agent working now has a green ring with a pulsing dot, a bold name and how long it has worked, and its line shows the model it runs on. No other state is drawn, so a stopped or finished run marks nothing.
- FR-003 With no live run, each agent's model can be changed in the list, as in the team list before.
- FR-004 The run is a plain line under the title while it is live: who is working, the step and the time. There is no run row, so the menu opens with nothing outlined.
- FR-005 The menu fits its content up to a maximum height and scrolls beyond it. This replaces the fixed heights of [057](../057-menu-style/spec.md) acceptance 4.
- FR-006 The Orchestra window's logo plays its notes when the window opens. Nothing else in the window changes.
- FR-007 The orchestration and the agents' models are locked only while a team run is live, or while the run just sent is not listed yet and the thread is busy. A thread that is busy or connecting for another reason leaves them editable.

## Acceptance

1. During a run of Eva Team the menu lists three agents, the working one marked with its time, and the three model logos start in one column.
2. After the run stops the menu marks no agent and shows nothing in red.
3. With no run, a model chosen on an agent's line is kept for that thread.
4. Opening the Orchestra window plays the logo's notes.
5. T3's type check has no error, and the menu is seen on the owner's T3 Code with a dev build.
