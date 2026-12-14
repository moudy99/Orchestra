# Decisions · Own and persist each run durably

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Two independent retry owners could dispatch the same change, so a negative owner result is a valid decision and must block subsequent live integration. One atomic journal authority prevents event and intent drift. A second writable cache would create a competing source of truth. A standalone process cannot confer host integration rights, so the local channel is selected only if local execution and supported authenticated bridging are both proved.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 refusals unprotected. Choose the explicit OwnerProof, JournalVersion and Frame boundaries and prove each refusal named in the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The predecessors are listed in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance.

The constraints come from Orchestra W04b and A03, A04, A07, A08, A14, A16, A17, A21. Use the [fixture inputs](quickstart.md) below the feature boundary only where relevant. Production adapter work requires a positive owner proof.
