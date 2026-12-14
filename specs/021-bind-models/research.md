# Decisions · Budget work and bind roles to models

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Elapsed wall time across a user question would consume compute the user never used, and summing parallel tests would triple a shared interval, so run time is the union of active intervals. A prompt can guide a model but cannot enforce tool isolation, so independent provider capability evidence is required before any real call. A model switch can change the data recipient, so explicitly approved bindings and effect reconciliation protect both privacy and idempotency.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 refusals unprotected. Choose the explicit Budget, Binding and Fallback boundaries and prove each refusal named in the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The predecessors are listed in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance.

The constraints come from Orchestra W05c, W06a, W06b and A03, A12, A13, A14, A17. Use the [fixture inputs](quickstart.md) below the feature boundary only where relevant.
