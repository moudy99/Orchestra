# Decisions · Produce a verified final report

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A verified index lets users inspect every claim. A model-authored success flag alone cannot establish a completed run.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a required report was removed or an accepted issue lacks affirmative recheck evidence. Choose the explicit FinalIndex boundary and prove that completion pauses without a false success and identifies the missing proof. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

010-store-artifacts, 011-scope-handoffs, 032-exercise-team. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W09b and A10, A11, A16, A17. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No publishing, destructive cleanup or fabricated usage estimates.
