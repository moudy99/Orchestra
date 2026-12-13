# CompiledGraph · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| CompiledGraph | `entryId`, `nodes`, `ports`, `bindings`, `conditions`, `joins`, `repeats`, `budgets`, `sourceMap` |
| CompiledGraph.repeats | each repeat has a positive finite counter, enforced increment, valid exit and visible exhaustion state |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One deterministic route exists for every declared outcome and all successful paths include the required gates. |
| Refused or interrupted evidence | Publication fails and identifies each affected node, port or edge. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Index IDs, verify reachability and terminal reachability, check branch types and exhaustive disjoint conditions. Prove required inputs dominate consumers or arrive through a complete join. Remove declared bounded back edges and require the remaining graph to be acyclic. Check repeat charges, split membership, matching joins, approval dominance and exclusive writers on every path. See [implementation sequence](plan.md) for the final integration.
