# Decisions · Rerun a historical workflow

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

An old approval authorizes only its original subject. A fresh run must pass preflight again even when its team bytes are unchanged.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a historical permission was revoked or a write remains uncertain. Choose the explicit RestartChoice boundary and prove that the affected option is blocked with a reason and no grant is reused. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

012-start-run, 016-control-run, 023-fallback-models, 047-browse-history. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13b and A07, A14, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No alteration of historical results or reuse of old execution credentials.
