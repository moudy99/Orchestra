# Decisions · Restrict each agent's handoff

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A role-specific manifest bounds disclosure. Passing the whole transcript could leak unrelated project context to an alternate model.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a permitted filename points outside the run or the parent digest changed. Choose the explicit Handoff boundary and prove that zero external bytes are returned and the run identifies the broken reference. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

009-correlate-results, 010-store-artifacts. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W03b and A06, A16, A17. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No ambient repository access, provider dispatch or permission expansion.
