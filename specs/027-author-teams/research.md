# Decisions · Exchange teams and edit agents and routes

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

A self-contained document can be verified before any file access. Provider labels can travel while local authorization cannot. A step override needs its own identity since Staff performs two distinct evaluations. Editing the role directly changes both assignments. One reducer gives keyboard and pointer interaction identical semantics. Canvas position must never be interpreted as execution order.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 cases unprotected: a package with an unknown version, redirected asset or hidden grant, a skill above the role ceiling or a repeated primary, and a removed required edge or unbounded cycle. Choose the explicit PortableTeam, AssignmentDraft and GraphEdit boundaries and prove each refusal from the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

See the predecessors in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W11a–W11b and A17, A18, A19, A20. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. The exclusions in the [spec](spec.md) apply.
