# Decisions · Remove Orchestra without disturbing T3

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A per-user uninstall must not infer ownership from a directory prefix. Explicit inventory protects user data and independent application updates.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a writer is unsettled or an owned location now points elsewhere. Choose the explicit Uninstall boundary and prove that it stops safely, leaves unknown data intact and identifies the remaining item. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

050-remove-history, 053-install-windows, 054-upgrade-windows. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W14b and A23, A25. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No deletion of T3 profiles, user repositories, active evidence or unrelated processes.
