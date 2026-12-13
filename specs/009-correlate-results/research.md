# Decisions · Correlate replies to the active attempt

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Thread labels and model names can repeat. Correlation by persisted attempt and source survives a display-name change.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — A1 was superseded or a parent digest differs. Choose the explicit Delivery boundary and prove that it is classified as stale with zero progress on H2. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

008-decode-reports. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W02b and A03, A05, A10. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No new scheduler, subscriptions or live provider requests.
