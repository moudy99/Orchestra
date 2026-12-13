# Decisions · Verify one local implementation commit

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A branch tip alone cannot identify who wrote a commit. Separate effect evidence prevents adopting an unrelated change on restart.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a hook fails, an extra path is staged or another writer changes HEAD. Choose the explicit WriteIntent boundary and prove that no unverified revision is accepted and all pending user changes remain available. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

014-claim-assignments, 029-isolate-workspace. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W08b and A08, A14, A15. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No remote publication or deleting failed work. Host commits and local commits must be mutually exclusive.
