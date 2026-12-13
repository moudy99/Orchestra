# Decisions · Adjudicate tester defects

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Matching titles alone would combine unrelated defects. Keeping raw occurrences permits later adjudication without erasing prior decisions.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — two possible matches disagree or a defect has no decision. Choose the explicit Defect boundary and prove that the ambiguous items stay unresolved and completion is blocked. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

018-join-testers. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W05b and A11, A12. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No new severity threshold for defects and no implicit human override.
