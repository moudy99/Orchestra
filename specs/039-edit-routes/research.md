# Decisions · Build teams by graph or keyboard

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

One reducer gives keyboard and pointer interaction identical semantics. Canvas position must never be interpreted as execution order.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — I remove a required edge or connect an unbounded cycle. Choose the explicit GraphEdit boundary and prove that the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

035-compile-graph, 038-edit-assignments. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11b and A18, A19, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No arbitrary code expressions, automatic graph repair or direct scheduler access.
