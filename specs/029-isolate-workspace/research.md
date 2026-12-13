# Decisions · Prepare an isolated writable workspace

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Separate working trees protect the developer’s existing edits. Locking a display path alone misses alternate paths to the same workspace.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a second run requests the same writable location or the parent moves. Choose the explicit Workspace boundary and prove that the competing write is refused and existing work is preserved. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

016-control-run, 025-persist-run-state, 028-write-plans. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W08a and A14, A15. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Use a generated repository for tests. No push, reset, automatic stash or removal of user work.
