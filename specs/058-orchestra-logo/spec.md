# Spec · An Orchestra logo

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the simple menu](../057-menu-style/spec.md), released in 3.1.1.

## Why

The owner, on 2026-12-17: "now need to have logo ( icon logo for this ) so this will show in the button - orch page - each converstion that use orac will always show this logo in its left side". The threads to mark are those that "ran or switched on". After several rounds of drawings the owner chose "7 · The melody": three agents as coloured notes climbing a staff, joined by a beam that is the conductor's baton with a spark at its tip.

## User stories

- **US1** · As a user, I recognise Orchestra by one logo wherever it appears.
- **US2** · As a user, I see at a glance in the thread list which conversations use Orchestra.

## Acceptance

1. The Orchestra button in the composer shows the logo in place of the people icon.
2. The Orchestra window's header and the menu's preview in How to add show the logo.
3. A thread in the sidebar shows the logo on the left of its first line when Orchestra is switched on in it, when it stored a run's ticket, or when the published run list holds a run of that thread. Its tooltip and label say "Uses Orchestra". Both sidebar layouts show it.
4. The logo keeps its colours in light and dark themes. Its staff lines use the text colour.
5. The sidebar reads the run list once for all threads, not once for each row.
6. The patches still apply once each, and a second build changes nothing.

## Out of scope

- The Orchestra divider in a thread's timeline keeps its icon, because T3 Code's divider takes only a Lucide icon.
- A thread whose only run has left the 50 newest published runs and whose ticket is not stored under its id loses the mark.
