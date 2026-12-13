# Decisions · Save immutable handoff evidence

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A durable reference follows byte verification. Treating file existence as acceptance would allow a partial write to satisfy a gate.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the store stops after publishing bytes but before linking them. Choose the explicit Artifact boundary and prove that unlinked bytes cannot count as complete and matching evidence can be linked once. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

008-decode-reports. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W03a and A06, A16. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Reading arbitrary user paths, remote storage and report sharing are excluded.
