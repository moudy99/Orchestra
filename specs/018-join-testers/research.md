# Decisions · Join independent tester reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Membership is stronger than counting results. A duplicate cannot stand in for a missing tester and a rename cannot reset progress.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — UI replies for H1 or its assignment is cancelled. Choose the explicit TestGroup boundary and prove that the join names UI as outstanding and neither existing success is discarded. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

015-accept-results, 017-score-reviews. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W05b and A10, A14. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Defect evaluation and live test environment setup are separate.
