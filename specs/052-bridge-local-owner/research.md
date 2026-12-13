# Decisions · Connect a local owner when required

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A standalone process cannot confer host integration rights. Select this branch only if local execution and supported authenticated bridging are both proved.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a remote peer, unsupported protocol, forged actor or oversized message is presented. Choose the explicit Frame boundary and prove that no project data is read and no work is scheduled. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 024-select-run-owner, 025-persist-run-state. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W04b and A03, A04, A07, A14, A17, A21. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Conditional work only. Do not introduce an open web listener, second writable journal or new UI shell.
