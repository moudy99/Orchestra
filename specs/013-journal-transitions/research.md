# Decisions · Commit ordered state transitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A transaction may contain several events. Treating event sequence and state version as the same number would misclassify valid answers.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — two workers act on version 4 or a write fails midway. Choose the explicit Transition boundary and prove that no partial cursor, event, counter or reservation becomes visible. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

012-start-run. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W04a and A07, A08, A14. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No selected production persistence driver or automatic external effects.
