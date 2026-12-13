# Decisions · Claim and dispatch one assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

The operation represents an intended effect while attempts represent deliveries. Treating every retry as new work could duplicate a commit.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the transport disconnects after submission but before acknowledgement. Choose the explicit Attempt boundary and prove that the operation is marked uncertain and zero blind resends occur. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

009-correlate-results, 013-journal-transitions. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W04b and A03, A08. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No real T3 dispatch or assumption that transport failure means nothing happened.
