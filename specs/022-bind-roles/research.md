# Decisions · Resolve role permissions and prompts

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A prompt can guide a model but cannot enforce tool isolation. Require independent provider capability evidence before any real call.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the host cannot deliver the system prompt or a skill requests a forbidden tool. Choose the explicit Binding boundary and prove that the unmet capability is visible and no project context is sent. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 011-scope-handoffs, 012-start-run. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W06a and A03, A17. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No credential storage, live provider invocation or fallback dispatch.
