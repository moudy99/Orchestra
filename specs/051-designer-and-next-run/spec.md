# Spec · Designer commands without arguments, and the next run in a thread (3.0, part 8)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The eighth part of Orchestra 3.0, after [the designer commands in the slash menu](../050-slash-menu/spec.md).

## Why

Three things from the owner's first use of the commands in the slash menu.

- `/edit-orch` alone was refused: "it show No orchestration with that id. Pick one from the list. while it should show to mee all orch that is i'm have to edit".
- `/add-orch` alone: "the skill driven me the full ccyel to create the orch that i want".
- Only the first message of a thread started a run: "if it complete and i send message again it tread as normal thread not contiue noraml not using orch".

## User stories

- **US1** · As the owner, `/edit-orch` with nothing after it shows me the orchestrations I can edit and lets me pick one.
- **US2** · As the owner, `/add-orch` with nothing after it leads me step by step to a finished orchestration.
- **US3** · As the owner, with Orchestra on, a message I send after a run has finished starts the next run in the same thread.

## Acceptance

1. `/edit-orch` with no text, or with text whose first word is not the id of an orchestration in the library, is sent as a designer call for an edit that names no orchestration. The whole text is kept as the request. Nothing is refused, and the toast "No orchestration with that id" is gone.
2. `/edit-orch <id> <text>` with a known id is sent as before, naming the orchestration and its revision.
3. For an edit that names no orchestration the designer lists the orchestrations that can be edited and asks the user to pick one with the thread's question tool. It does not choose for the user. It skips the question only when the request names exactly one of them. The protected starter and archived or damaged orchestrations are not offered.
4. The designer leads the user through the design one step at a time, says which step it is, and asks with the question tool where the answer is a choice. With no description it starts at the first step. For an edit it asks what to change when the request does not say.
5. With Orchestra on in a thread, a plain message starts a run when no run is live in that thread: no agent turn is running in the thread, and the thread's newest run is not running and not waiting for an answer. This holds for the first message and for every later one. Each run has its own ticket.
6. While a run is live, a message is sent to the thread as it is, so answers and corrections reach the conductor.
7. With Orchestra on, the menu locks the orchestration and the models only while a run is live, by the same rule as the send. After a run has finished they can be changed for the next run. The header says "Your next message starts a team run" or "A run is in progress in this thread".
8. The conductor is told that a thread can hold several runs and never to reuse an earlier run's ticket, request file, agents or answers.
9. Composer patch P3 passes the thread's phase and no longer passes the route kind and the thread. Patch P2 passes the phase to the menu. The patch count is unchanged.
10. Sending `/add-orch` or `/edit-orch` in a thread where Orchestra is on turns Orchestra off in that thread and says so in a notice, so the replies to the designer's questions reach the designer and do not start a run.
11. Each run uses the library as it is when the message is sent: the send reads it again every 5 seconds. A model set for the orchestration is read again for each run. Only the models picked in the thread's own menu stay with the thread.

## Limits

- The interface reads the published run list every 2 seconds. A message sent within that time after a run finished, while no agent turn is running, is sent as a plain message.
- A message meant as a remark, sent after a run has finished with Orchestra still on, starts a run. Turn Orchestra off in the menu to talk to the thread's agent.
- In a Git repository the next run starts from the commit the project folder is on then.
- A run that never reaches an end stays live: the conductor was stopped or failed in the middle, or a question was never answered. That thread starts no further run and its menu stays locked. Use a new thread. A conducted run has no stop command yet.
- After a designer command the owner turns Orchestra on again in the menu to start the next run in that thread.
- An orchestration saved less than 5 seconds before the message is sent may still be used in its earlier revision.
- When Orchestra is turned on while the thread's agent is working on something else, the header also says "A run is in progress in this thread" until that turn ends.

## Out of scope

- A list of orchestrations inside the slash menu itself.
- The README and the release.
