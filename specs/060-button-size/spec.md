# Spec · A colour ring on the Orchestra button when on

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the stopped run](../059-stop-run/spec.md), released in 3.2.1. Released as 3.2.2.

## User story

The owner said the on state's tint and ring did not show that Orchestra is on, asked to see four options, and chose D, a colour ring.

## Requirements

- FR-001 When Orchestra is on, the composer button has a 1-pixel ring in the logo's colours (rose, amber, green, violet) that flows slowly around it, and its label is semibold. T3's own pressed fill is not used.
- FR-002 When Orchestra is off, the button has no ring, a grey logo and "(off)", as in 3.2.1.
- FR-003 With reduced motion the ring stays still. The button keeps T3's small composer size and its own hover.

## Acceptance

1. Turning Orchestra on shows the flowing ring and the bold label, and turning it off removes both.
2. T3's type check has no error in Orchestra's files.
