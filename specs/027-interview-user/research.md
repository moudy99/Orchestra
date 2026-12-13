# Decisions · Clarify requirements across drafts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Explicit deltas let the owner see scope changes. A free-text acknowledgment cannot identify which revision was accepted.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — an earlier tab presents D1 after D2 was issued. Choose the explicit Draft boundary and prove that D2 remains current and no approval or planning action is accepted. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

007-approve-scope, 011-scope-handoffs, 016-control-run, 022-bind-roles. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W07a and A04, A05. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No editing the codebase and no plan generation before approval.
