# Decisions · Remove selected inactive history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Physical deletion cannot be rolled back. A durable plan and rechecked ownership prevent an interrupted operation from widening its scope.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a selected run becomes active or a directory is redirected after preview. Choose the explicit RemovalIntent boundary and prove that cleanup stops before touching protected files and the changed inventory is shown. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

047-browse-history, 049-export-evidence. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13b and A16, A23, A25. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No unattended expiry period, workspace deletion or account cleanup.
