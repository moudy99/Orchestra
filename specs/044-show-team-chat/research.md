# Decisions · Follow specialists in the original chat

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Separate attempt badges express parallel work accurately. A single global selector cannot represent multiple active models.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a second tab answers an open question. Choose the explicit ChatActivity boundary and prove that the stale action closes without another answer and my scroll and unsent feedback survive. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

027-interview-user, 042-capture-request, 043-project-run-events. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W12b and A03, A04, A21. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No simulated placement counted as native acceptance and no mutation of the ordinary provider picker.
