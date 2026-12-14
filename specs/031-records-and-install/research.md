# Decisions · Export and remove run records and install Orchestra

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A preview bound to exact bytes prevents an approved list from silently changing between review and export. Physical deletion cannot be rolled back. A durable plan and rechecked ownership prevent an interrupted operation from widening its scope. An owned manifest supports repair without modifying installed T3 resources. Packaging technology depends on the supported registration interface established in 001.

## Alternative and consequence

Treating the happy path as sufficient would leave three cases unprotected: a selected report changes after preview or I cancel, a selected run becomes active or a directory is redirected after preview, and signature validation fails or the connected host pairing is unsupported. Choose the explicit ExportPreview, RemovalIntent and PackageManifest boundaries and prove the protected outcome of US2, US5 and US8. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The predecessors are listed in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first and leave live acceptance open if unavailable.

The constraints come from Orchestra W13b, W14a and A01, A02, A16, A17, A23, A24, A25. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. The exclusions in the [spec](spec.md) apply.
