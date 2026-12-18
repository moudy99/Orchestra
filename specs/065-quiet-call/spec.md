# Spec · A sent call shows only the team and the request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the menu shows only the team](../063-menu-timeline/spec.md), released in 3.3.1. For 3.3.2.

## User story

When the owner sends a message with Orchestra on, the message in the thread shows everything the composer's model needs to lead the run: the call marker, the ticket, the request's hash, each agent's model and options, the mode and the instruction to read `conduct.md`. The owner wants it to show only the Orchestra logo, the orchestration's name and the request, with the rest still sent in the same message.

## Requirements

- FR-001 A sent message that starts an Orchestra run shows the Orchestra logo and "Orchestra · " with the orchestration's name, then the request as the user wrote it, images and context included.
- FR-002 The call lines under the request are not shown. The text the model receives is unchanged.
- FR-003 Any other message is shown as before, including a message that looks like a call but carries a line Orchestra does not write, so nothing can be hidden from the owner that the model still reads.

## Acceptance

1. A message sent with Eva Team shows the logo, "Orchestra · Eva Team" and the request, and none of the call lines.
2. The run starts and conducts as before.
3. T3's type check has no error with the patch applied.
