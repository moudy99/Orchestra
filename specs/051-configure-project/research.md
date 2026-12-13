# Decisions · Configure team defaults and grants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Per-project preferences prevent an approved provider for one repository from automatically receiving another project’s context.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a required provider disappears or access is revoked during an active run. Choose the explicit ProjectSettings boundary and prove that new disclosure is prevented and the user sees which binding needs attention. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

022-bind-roles, 036-manage-library, 043-project-run-events. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11a and A13, A17, A20, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No account provisioning, plain-text secrets or new retention defaults.
