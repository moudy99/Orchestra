# Decisions · Connect a verified T3 assignment

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A completed child thread does not by itself establish a verified model, human decision or external effect. Record each independently.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — T3 retries an interrupted operation or an answer lacks authenticated ownership. Choose the explicit HostTurn boundary and prove that the run pauses for reconciliation and neither a repeated effect nor approval is accepted. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 022-bind-roles, 023-fallback-models, 025-persist-run-state. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W06a and A03, A04, A08, A13, A17. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No composer installation, credentials in snapshots or writable production agents.
