# Decisions · Freeze a run at submission

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Snapshots preserve reproducibility. Late resolution against the current library would alter an in-flight run.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the request is retried after F changes. Choose the explicit Start boundary and prove that the original run stays unchanged and a conflict explains why a new key is needed. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

007-approve-scope, 010-store-artifacts. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W04a and A07, A18. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No real database selection, provider calls or composer controls.
