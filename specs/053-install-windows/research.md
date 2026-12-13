# Decisions · Install Orchestra once per user

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

An owned manifest supports repair without modifying installed T3 resources. Packaging technology depends on the supported registration interface established in 001.

## Alternative and consequence

Treating the happy path as sufficient would leave this case unprotected — signature validation fails or the connected host pairing is unsupported. Choose the explicit PackageManifest boundary and prove that no registration or T3 file changes occur and a compatibility report explains the stop. Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

001-t3-integration (require the relevant verified capability for live work), 041-register-composer, 042-capture-request, 051-configure-project. The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use a disposable fixture first. Live evidence needs a supported surface, matching desktop and connected server versions, an authorized profile and cleanup evidence. Leave live acceptance open if unavailable.

The constraints come from Orchestra W14a and A01, A02, A24. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. No real installation, signing or distribution without separate authorization. Fixture manifests cannot establish compatibility.
