# Decisions · Run the Full Team correction journey

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Reusing the same correction path prevents a tester-discovered bug from skipping independent review. Isolated test work avoids interference between testers.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — one tester is missing, an old H2 result arrives or Staff remains uncertain. Choose the explicit Journey boundary and prove that no terminal success appears and the unresolved evidence is named. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

018-join-testers, 019-validate-defects, 026-connect-t3-agents, 031-review-revisions. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W09b and A10, A11, A12, A14, A15. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Fixture integration first. A live pilot and final evidence export are separate.
