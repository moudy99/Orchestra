# Decisions · Inspect and rerun run history

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Reports are untrusted input even when they came from a configured provider. Treating the display path as authorization would expose unrelated files. A stable cursor prevents skipped or duplicated runs as new activity arrives. Display metadata belongs to the immutable run snapshot. An old approval authorizes only its original subject. A fresh run must pass preflight again even when its team bytes are unchanged.

## Alternative and consequence

Treating the happy path as sufficient would leave three cases unprotected: a replaced, removed or unsafe report opened after access changed, a detached project or revoked access during pagination and a revoked historical permission or uncertain write. Choose the explicit ReportView, HistoryPage and RestartChoice boundaries and prove the US2, US5 and US8 outcomes. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The predecessors are listed in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W13a–W13b and A07, A14, A16, A17, A21, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant.
