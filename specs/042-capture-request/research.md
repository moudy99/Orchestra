# Decisions · Submit exactly one team request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

An optimistic clear loses a user draft when dispatch fails. Clearing by matching receipt protects text written after Send.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a model is unavailable or the user switches threads during preflight. Choose the explicit Submission boundary and prove that no work starts against the wrong project and unsent edits remain recoverable. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

012-start-run, 022-bind-roles, 041-register-composer. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W12a and A01, A07, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No changes to ordinary T3 input handling while off and no implicit cancellation when changing mode.
