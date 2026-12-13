# Decisions · Inspect the live Workflow tab

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Node identity alone loses earlier visits after a repeat. A stable visit selection preserves evidence during live updates.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a pause is pending or a tester is missing. Choose the explicit VisitView boundary and prove that the blocker names the outstanding assignment and no new action is sent. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

016-control-run, 043-project-run-events, 044-show-team-chat. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13a and A14, A20, A21. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No editing the pinned workflow or running commands from a diagram.
