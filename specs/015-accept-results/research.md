# Decisions · Settle verified work once

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A second comparison closes the gap while files are being written. Early validation alone misses a changed run.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a file is missing or cancellation wins while evidence is staged. Choose the explicit Settlement boundary and prove that no next work opens and staged evidence is recoverable. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

011-scope-handoffs, 014-claim-assignments. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W04b and A05, A08, A10. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No UI projections or provider-specific wire handling.
