# Decisions · Bound correction rounds

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A shared counter prevents endless switching between QA and review. Separate canonical counters protect against repeated fixes under renamed titles.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a previously charged defect returns under an alias after restart. Choose the explicit Correction boundary and prove that the run pauses with its history and no new round or planning action is written. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

016-control-run, 017-score-reviews, 019-validate-defects. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W05c and A09, A11, A12. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Elapsed-time and step accounting use a separate decision. Product budgets do not apply to GitHub review jobs.
