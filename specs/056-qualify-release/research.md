# Decisions · Qualify the first Windows pilot

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

An offline simulation establishes logic only. A release verdict requires direct observations of installation, agent identity, controlled writes and removal on every claimed pairing.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a required case lacks evidence or a destructive regression appears. Choose the explicit Qualification boundary and prove that the pairing stays unqualified and identifies the failing case and recovery owner. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 032-exercise-team, 033-finalize-run, 044-show-team-chat, 045-inspect-workflow, 046-inspect-artifacts, 048-rerun-snapshot, 049-export-evidence, 050-remove-history, 051-configure-project, 054-upgrade-windows, 055-uninstall-windows. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W15a and A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. This feature prepares a decision. It does not publish binaries, create a release or authorize paid activity.
