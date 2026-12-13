# Decisions · Compile safe decisions and loops

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A diagram can hide a bypass through a second return edge. Structural validation plus runtime budgets provides independent protection.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a return bypasses its counter, an input exists on only one branch or two writers overlap. Choose the explicit CompiledGraph boundary and prove that publication fails and identifies each affected node, port or edge. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

020-bound-corrections, 021-budget-work, 034-version-workflows. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W10b and A18, A19. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No specialized host scheduler and no canvas coordinates in routing decisions.
