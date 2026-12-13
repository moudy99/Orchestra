# Decisions · Register Orchestra beside the model picker

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A working library command cannot prove a bundled composer contribution. Without an approved hook this feature remains blocked after fixture work.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the host build changes or registration is unsupported. Choose the explicit Contribution boundary and prove that ordinary chat still works and no alternate frontend is installed. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 033-finalize-run, 040-recover-drafts. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W12a and A01, A02, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No DOM injection, host patch, overlay, automatic frontend replacement or provider-only simulation of the button.
