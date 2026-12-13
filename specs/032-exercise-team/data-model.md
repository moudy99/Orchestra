# Journey · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Journey | `snapshotId`, `criteria`, `commitChain`, `groupIds`, `issueLedger`, `reviewCount`, `qaCount` |
| Journey.groupIds | one frozen group per testing visit, with all required members attributed to the same head |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One correction produces H3, fresh review and three new reports at H3 before finalization. |
| Refused or interrupted evidence | No terminal success appears and the unresolved evidence is named. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Reserve distinct isolated test assignments. Share only immutable reviewed inputs. Fan out within capacity, join all required reports, then request one independent Staff adjudication. Compose existing use cases through one journal. Route valid defects back through the same Planner, Implementer and Reviewer path. Reopen coverage on each new head and preserve advisory decisions. See [implementation sequence](plan.md) for the final integration.
