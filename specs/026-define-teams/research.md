# Decisions · Version, compile and manage team definitions

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A distinct editable format avoids weakening the fixed v1 contract. Immutable revisions preserve the evidence behind older runs. A diagram can hide a bypass through a second return edge. Structural validation plus runtime budgets provides independent protection. Stable IDs make rename and restore safe. Using names for references would misattribute earlier reports.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 cases unprotected: a malformed imported revision, a counter bypass, one-branch input or overlapping writers, and a stale save or name collision. Choose the explicit WorkflowRevision, CompiledGraph and LibraryEntry boundaries and prove each refusal from the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

See the predecessors in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W10a, W10b and W11a and A18, A19, A20, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. The exclusions in the [spec](spec.md) apply.
