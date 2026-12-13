# Decisions · Pause, resume and cancel safely

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A durable stop barrier survives a process crash. Disabling a UI button alone cannot stop a pending worker.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a writer is still running. Choose the explicit Barrier boundary and prove that no new work is scheduled and cancellation completes only after effects are reconciled. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

015-accept-results. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W04c and A08, A14. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No removal of user files, termination of unrelated sessions or forced lease transfer.
