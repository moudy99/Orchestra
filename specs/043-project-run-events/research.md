# Decisions · Rebuild one consistent run view

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

One contiguous cursor prevents chat and workflow from diverging. Rebuilding a projection must never resubmit an operation.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the cursor expires or two payloads disagree at the same sequence. Choose the explicit ViewCursor boundary and prove that later updates are held until a verified snapshot replaces the inconsistent view. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

013-journal-transitions, 015-accept-results, 026-connect-t3-agents. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W12b and A03, A14, A21. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No mutation of the event journal, durable retry policy or host-specific UI styling.
