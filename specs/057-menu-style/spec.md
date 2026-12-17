# Spec · A simple Orchestra menu in the theme's colours

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the How to add examples](../056-how-to-examples/spec.md), released in 3.1.0.

## Why

The owner, on 2026-12-16, after 3.1.0: "update the dialog make it nice style like the orch page + also the drop down need to update style". The dialog is the Orchestra menu that opens from the switch in the composer, and the drop down is its orchestration picker. On a first build with gradients and motion the owner said: "this is to much as the ( icon should be not like this ) as it should fix all colors when user change to dark or anything + make it dialog simple to user". Then: "the dropdown should fixed size if the orch alot so it can scroll in . also the section that show agents of this orch if alot so i can scroll in so the sizes never change whne i select any new orch". And: "remove the This thread conducts the run on the composer's model from the dialog just mention that the model you select is the model that work as orch". Then: "need to update the dialog to be simple and follow the t3 design system style". Asked whether the colours that mark a state should follow the theme too, the owner said "yes add 1 then create PR and publish".

## User stories

- **US1** · As a user, the Orchestra menu stays simple and its picker tells me how big each orchestration is.
- **US2** · As a user, the colours Orchestra 3.1 added follow T3 Code's theme, light, dark or any other.

## Acceptance

1. The picker shows the chosen orchestration's name and its number of agents. Its list shows the same for each orchestration and marks the chosen one as T3 Code's own selects do.
2. The menu follows T3 Code's own popovers: a plain title with the state under it and the switch beside it, sentence-case section labels and one Open Orchestra button. The composer button uses T3 Code's own pressed look while Orchestra is on, not a fixed green.
3. The window's badge, its tabs' active icon and the How to add tab use the theme's primary, muted and border colours. They have no fixed green, no gradient and no white text. The Default button in Definitions keeps the outline button's look and shows a check.
4. The picker's list is at most 16rem high and scrolls. The route takes two lines and the team list a fixed height, each scrolling when it holds more, so the menu keeps its size when another orchestration is chosen.
5. The team list has no row for this thread. A line under it says that the model selected in the composer runs the orchestration.
6. The colours that mark a state use T3 Code's `success`, `warning` and `info` colours: a running agent or run, a run waiting for you and a finished run, in the menu, the window and the route. The Definitions cards have no gradient, and pulsing dots use T3 Code's stepped `animate-status-pulse` only when motion is allowed.
7. Everything the menu did before still works: the switch, the run card, choosing an orchestration, a model for each agent, a locked menu during a run, the warnings and Open Orchestra.

## Out of scope

- New states or a new layout for the window.
