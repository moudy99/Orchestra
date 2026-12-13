# Decisions · Recover installation and upgrades

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A package rollback alone cannot reverse schema changes. Compatible binaries and verified recoverable data must be considered together.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — T3 changes incompatibly or migration stops halfway. Choose the explicit Upgrade boundary and prove that new work is suspended and recoverable data and ordinary chat are preserved. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

025-persist-run-state, 047-browse-history, 053-install-windows. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W14b and A02, A08, A24. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No background auto-update service or host downgrade.
