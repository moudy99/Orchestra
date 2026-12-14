# Decisions · Connect agents, clarify scope and plan work

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A completed child thread does not by itself establish a verified model, human decision or external effect, so each is recorded independently. Explicit deltas let the owner see scope changes. A free-text acknowledgment cannot identify which revision was accepted. Task coverage exposes missing work before granting a writer access. Natural language summaries alone cannot prove coverage.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 refusals unprotected. Choose the explicit HostTurn, Draft and Plan boundaries and prove each refusal named in the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

The predecessors are listed in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance.

The constraints come from Orchestra W06a, W07a, W07b and A03, A04, A05, A06, A08, A13, A17. Use the [fixture inputs](quickstart.md) below the feature boundary only where relevant.
