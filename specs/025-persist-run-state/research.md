# Decisions · Persist the selected run journal

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

One atomic authority prevents event and intent drift. A second writable cache would create a competing source of truth.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a migration is interrupted or an unsupported newer schema is discovered. Choose the explicit JournalVersion boundary and prove that writes stop and the last verified state remains recoverable. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

024-select-run-owner. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W04b and A07, A08, A14, A16. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. Production adapter work requires a positive owner proof. No fallback from a failed migration to an empty database.
