# Spec · Every agent stays in the thread

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [any composer model can lead a run](../061-shell-for-agents/spec.md), released in 3.2.3. For 3.2.4.

## User story

During a run the owner saw only the agent that was working: its divider and its subagent card. When it finished, T3 Code folded the conducting turn behind "Worked for …" and hid every subagent card in it that was no longer running, so the thread lost the run's history. The owner wants every agent of the run to stay in the thread, so any of them can be opened.

## Requirements

- FR-001 In the thread, the subagent card of an Orchestra agent is never hidden in a turn fold, finished or running. Its divider stays with it.
- FR-002 An Orchestra agent's card has a title that ends in ` · ` and a step id (lowercase letters, digits and hyphens), as the conductor names it, and a task file in Orchestra's runs folder. T3 Code drops the prompt of a finished subagent that has a title and a result when a thread is loaded again, so a card whose prompt T3 marked as omitted counts on its title alone.
- FR-003 Other subagents fold as T3 Code folds them, except one started in the same provider turn as an Orchestra agent, which T3 Code keeps or folds with it.
- FR-004 When T3 Code's code at that point changes, the interface build stops and names the patch instead of building a broken interface.

## Acceptance

1. After a run's agents finish, each card and divider is still shown in order, and each card opens that agent's thread.
2. A subagent that is not an Orchestra agent is folded as before.
3. After T3 Code is restarted, the finished agents of an earlier run are still shown.
4. Every patch applies once to T3 Code 0.1.16's source, and T3's type check has no error in Orchestra's files or in the patched `MessagesTimeline.logic.ts`.

## Limit

When a thread is loaded again, T3 Code's server leaves out of each page of history the finished subagents of a completed turn with more than 150 items before its last reply. Those cards load only when "Worked for …" is opened, which no change in the interface can avoid.
