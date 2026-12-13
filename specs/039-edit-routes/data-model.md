# GraphEdit · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| GraphEdit | `nodeIds`, `edgeIds`, `ports`, `position`, `condition`, `joinId`, `counterId`, `selectedId` |
| GraphEdit.edgeIds | unique stable references with compatible source output and target input types |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Both documents compile to the same route and keyboard focus stays on the edited step. |
| Refused or interrupted evidence | The relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Add typed insert, connect, disconnect, reorder, join, repeat and remove actions. Store coordinates outside execution data. Restore original nodes, ports, edges and selection on undo. Support all actions using keyboard controls and named fields. Show exact incoming reports, required join members, allowed conditions, return target, maximum visits and exit behavior. See [implementation sequence](plan.md) for the final integration.
