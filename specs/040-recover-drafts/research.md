# Decisions · Recover unfinished editor work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A successful response for a prior edit is insufficient to mark newer work saved. Generation and parent solve different races.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a second window published a new parent while I was editing. Choose the explicit EditorDraft boundary and prove that a comparison preserves both versions and offers reapplication or a separate copy. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

036-manage-library, 039-edit-routes. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11b and A18, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No provider requests or changes to active runs.
