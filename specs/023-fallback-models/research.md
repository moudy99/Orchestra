# Decisions · Switch models on proven capacity loss

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A model switch can change the data recipient. Explicitly approved bindings and effect reconciliation protect both privacy and idempotency.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the primary was denied a tool or its write is uncertain. Choose the explicit Fallback boundary and prove that no alternate receives data and the run shows the precise recovery action. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

014-claim-assignments, 021-budget-work, 022-bind-roles. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W06b and A03, A13, A17. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No silent provider substitution, expanded access or retry after an unknown charge.
