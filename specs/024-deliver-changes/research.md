# Decisions · Isolate, verify and review a change

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

## Chosen approach

Separate working trees protect the developer’s existing edits. Locking a display path alone misses alternate paths to the same workspace. A branch tip alone cannot identify who wrote a commit. Separate effect evidence prevents adopting an unrelated change on restart. A new commit can regress earlier fixes. A review of only the most recent patch cannot establish cumulative clearance.

## Alternative and consequence

Treating the happy path as sufficient would leave the US2, US5 and US8 cases unprotected: a competing claim or moved parent, a failed hook, extra staged path or moved HEAD, and an omitted or replayed recheck. Choose the explicit Workspace, WriteIntent and ReviewRound boundaries and prove each refusal from the [contract](contracts/behavior.md). Record a changed decision with its evidence and rollback in [progress](progress.md).

## Prior evidence and remaining proof

See the predecessors in the [plan](plan.md). The baseline [offline simulation](../../src/simulate.ts) is a comparison point for existing behavior. It cannot establish this feature’s acceptance. Use deterministic fixtures with no host mutation, network access or paid model. Keep live permissions outside this change.

The constraints come from Orchestra W08a, W08b and W09a and A08, A09, A12, A13, A14, A15. Use the complete [fixture inputs](quickstart.md) below the feature boundary only where relevant. The exclusions in the [spec](spec.md) apply.
