# ReviewRound · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ReviewRound | `baseline`, `head`, `priorAcceptedIds`, `findings`, `rechecks`, `scoreArtifactId`, `roundId` |
| ReviewRound.rechecks | one evidence-backed disposition for every previously required unresolved issue on the current head |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One correction plan targets R1, R2 remains advisory and a fresh H2 review rechecks R1 before testing. |
| Refused or interrupted evidence | No test group starts and the missing recheck is named. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Check cumulative diff baseline and latest parent. Preserve occurrence IDs, explicit empty review and reproduction outcomes. Reject a silent disappearance or foreign-head recheck. Give Reviewer read-only context. Hand every finding to Staff. Route accepted batches through the correction ledger, new plan, implementation and fresh review. Allow only verified clear heads into testing. See [implementation sequence](plan.md) for the final integration.
