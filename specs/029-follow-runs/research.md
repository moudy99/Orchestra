# Decisions · Follow live runs and configure project defaults

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Separate attempt badges express parallel work accurately. A single global selector cannot represent multiple active models. Node identity alone loses earlier visits after a repeat. A stable visit selection preserves evidence during live updates. Per-project preferences prevent an approved provider for one repository from automatically receiving another project’s context.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 cases unprotected: a question already answered in another tab, an action requested while a pause or tester is outstanding and a provider revoked during an active run. Choose the explicit ChatActivity, VisitView and ProjectSettings boundaries and prove each refusal from the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

See the predecessors in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Follow the fixture and live-evidence rules in the plan’s technical context.

The constraints come from Orchestra W11a, W12b–W13a and A03, A04, A13, A14, A17, A20, A21, A22. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant.
