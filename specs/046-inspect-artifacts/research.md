# Decisions · Inspect linked evidence safely

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Reports are untrusted input even when they came from a configured provider. Treating the display path as authorization would expose unrelated files.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — a file is replaced, removed or contains an unsafe link. Choose the explicit ReportView boundary and prove that no external action runs and missing, changed or denied evidence is clearly distinguished. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

011-scope-handoffs, 033-finalize-run, 045-inspect-workflow. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13a and A16, A17, A21. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No integrity repair by filename substitution or automatic external navigation.
