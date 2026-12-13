# Decisions · Account for visits and active time

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Elapsed wall time across a user question would consume compute the user never used. Summing parallel tests would triple a shared interval.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the next action would start visit 101 or time is exhausted. Choose the explicit Budget boundary and prove that no further work starts and the exhausted allowance is displayed. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

014-claim-assignments, 016-control-run, 020-bound-corrections. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W05c and A12, A14. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No billing estimates, platform timeout changes or forced termination of an unverified writer.
