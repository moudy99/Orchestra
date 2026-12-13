# Decisions · Review and repair a changed revision

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A new commit can regress earlier fixes. A review of only the most recent patch cannot establish cumulative clearance.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the H2 reviewer omits the R1 recheck or replays H1 clearance. Choose the explicit ReviewRound boundary and prove that no test group starts and the missing recheck is named. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

017-score-reviews, 020-bound-corrections, 021-budget-work, 023-fallback-models, 030-verify-commit. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W09a and A09, A12, A13. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No GitHub actions, automatic merges or bypass of the review gate.
