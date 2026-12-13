# Decisions · Preview a redacted run export

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A preview bound to exact bytes prevents an approved list from silently changing between review and export.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a selected report changes after preview or I cancel. Choose the explicit ExportPreview boundary and prove that no unapproved bundle is created and a new preview is required. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

046-inspect-artifacts, 047-browse-history. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13b and A17, A23. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No upload, email, external sharing or automated publication.
