# Decisions · Verify a single durable execution owner

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Two independent retry owners could dispatch the same change. A negative result is a valid decision and must block subsequent live integration.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the host cannot prove transactions, cross-run locking or user identity. Choose the explicit OwnerProof boundary and prove that the unsupported route stays disabled and a missing capability is named. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 013-journal-transitions, 015-accept-results, 016-control-run. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W04b and A03, A07, A08, A14. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Separate composer feasibility from execution ownership. This investigation does not install a new runner.
