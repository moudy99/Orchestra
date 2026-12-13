# Decisions · Turn approved scope into a plan

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Task coverage exposes missing work before granting a writer access. Natural language summaries alone cannot prove coverage.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a task depends on itself, omits R1 or expands scope. Choose the explicit Plan boundary and prove that the prior plan and approved draft survive and implementation remains blocked. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

017-score-reviews, 019-validate-defects, 027-interview-user. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W07b and A04, A06. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No execution of planned commands, Git edits or automatic user consent.
