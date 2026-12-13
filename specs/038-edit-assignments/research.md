# Decisions · Edit agents and step overrides

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A step override needs its own identity since Staff performs two distinct evaluations. Editing the role directly changes both assignments.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a skill exceeds the role ceiling or an alternate repeats the primary. Choose the explicit AssignmentDraft boundary and prove that an accessible error points to the affected control and the draft remains editable. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

022-bind-roles, 036-manage-library. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11b and A18, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No API-key editor and no live role execution in preview.
