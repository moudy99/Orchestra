# Decisions · Manage saved teams

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Stable IDs make rename and restore safe. Using names for references would misattribute earlier reports.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — another editor publishes first or a trimmed name collides. Choose the explicit LibraryEntry boundary and prove that the current revision survives and I can compare changes or save a separate copy. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

035-compile-graph. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11a and A18, A20, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No cross-project sync or destructive deletion.
