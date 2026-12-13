# Decisions · Version an editable team definition

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A distinct editable format avoids weakening the fixed v1 contract. Immutable revisions preserve the evidence behind older runs.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — an imported revision has duplicate IDs, an unknown schema or a missing skill. Choose the explicit WorkflowRevision boundary and prove that the prior version remains runnable and the invalid element is identified. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

008-decode-reports. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W10a and A18, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No arbitrary scripts, graphical editor or changing active run bindings.
