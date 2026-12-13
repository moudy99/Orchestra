# Decisions · Validate specialist reports

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A tagged result distinguishes a verified empty list from lost evidence. Loose optional fields would admit a test report as a review.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — two results share an issue ID or a score is text. Choose the explicit Report boundary and prove that the offending field is identified and zero results from that batch advance. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

Independent against the existing v1 baseline. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W02b and A05, A09, A10. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Source authentication, final routing and file writes are excluded.
