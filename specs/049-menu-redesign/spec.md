# Spec · The Orchestra menu, redesigned (3.0, part 6)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The sixth part of Orchestra 3.0, after [runs in a folder without Git](../048-plain-folders/spec.md).

## Why

The owner's request for 3.0 also said to "revamp the dialog of the orchestra", and added: "now the main thred's model is the model that select in the inbut". Parts 1 to 5 changed how a run works. The menu that opens from the Orchestra button still had its 2.0 layout: the run's state was one line of small text in the footer, nothing showed the steps an orchestration goes through, and nothing said that the thread itself now conducts the run on the composer's model.

## User stories

- **US1** · As the owner, when I open the menu during a run I see at once who is working, on which model, for how long, and where the run is on its route.
- **US2** · As the owner, before I start I see the steps the chosen orchestration goes through and which model conducts it.
- **US3** · As the owner, I still choose the orchestration and each agent's model in the same place.

## Acceptance

1. When the thread has a run, the menu shows a run card under the header. It names the run's state in words ("<agent> is working", "The run waits for your answer", "Run completed", "Run stopped"), the time since the run started or the time it took, and a second line: the step that works now, the question that waits, the number of agent steps of a finished run, or the reason a run stopped. The model is shown when exactly one agent works. The second line is left out while the run's details are older than its state. Activating the card opens the Orchestra window on that run.
2. Under the orchestration choice the menu shows the route of the chosen orchestration as a row of named steps in order. Without a run the steps carry no state.
3. With a run of that orchestration, each step carries a state that is read out in words and never shown by colour alone: done (a check), working now (a dot), waiting for you (a pause sign), failed (a cross), passed (filled, no sign) or not started (a dashed outline). A step with no agent of its own that the run has gone past is "passed". When a correction sends the run back, the steps after the current one are "not started" again. A finished run has no step left "not started". A step whose agent failed stays "failed" after its pause question is answered, until a retry of that agent passes. With several agents in one step, the step is failed when the newest result of any of them is a failure.
4. A question step is matched to its route step by its name, `n-<step>-<visit>`, and the longest matching step name wins.
5. The team list starts with a row for the thread itself: "This thread", "conducts the run on the composer's model", and the model that is selected in the composer.
6. The agents, their model pickers, the working marks and the locked state of a started run work as before.
7. The footer keeps one line about questions and the Open Orchestra button. The line "No run in this thread yet" is gone.
8. The composer patch P2 passes the composer's selected model to the button. The patch count and the other patches are unchanged.

## Limits

- The route shows the forward order of the steps. Loops back are shown in the Definitions tab, not here.
- A run that stopped at a step with no agent of its own, such as a correction limit at the score, leaves that step "not started". The card gives the reason.
- The run's state and its details are read separately, so the card can show the state alone for a few seconds after a change.
- The row for the thread shows the model selected in the composer now. A run that started on another model does not show that model here.

## Out of scope

- The Orchestra window, its tabs and the run details.
- The README and the release.
