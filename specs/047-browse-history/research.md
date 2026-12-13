# Decisions · Search and reopen run history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A stable cursor prevents skipped or duplicated runs as new activity arrives. Display metadata belongs to the immutable run snapshot.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — the project is detached or access is revoked during pagination. Choose the explicit HistoryPage boundary and prove that the unavailable state is visible and no other project’s results are shown. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

033-finalize-run, 036-manage-library, 046-inspect-artifacts. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13b and A21, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No new run, mutation of an old result or global cross-project search.
