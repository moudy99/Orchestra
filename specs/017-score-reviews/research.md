# Decisions · Route reviewed findings

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Exact ID comparison prevents one duplicate score from concealing a missing finding. Full Team uses numeric scores independently of contributor CI labels.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a finding is missing, repeated or from another revision. Choose the explicit Evaluation boundary and prove that no correction or tester group opens and the missing evidence is identified. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

008-decode-reports, 013-journal-transitions. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W05a and A06, A09. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Charging budgets and starting testers belong to later work.
