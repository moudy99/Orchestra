# TestGroup · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| TestGroup                       | `groupId`, `visitId`, `reviewedHead`, `requiredAssignments`, `acceptedReports`, `joinKey`                                       |
| TestGroup.requiredAssignments   | frozen nonempty unique assignment IDs at split time, independent of display names                                               |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | Three unique reports produce one validation request after UI finishes.                                                          |
| Refused or interrupted evidence | The join names UI as outstanding and neither existing success is discarded.                                                     |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Snapshot required slots and read-only inputs at one head. Derive status from set equality and verified coverage. A completed test finding a bug is distinct from a blocked test. Accept only the active attempt per slot. Save one report and conditionally reserve a single join key when the remaining set becomes empty in the transaction. See [implementation sequence](plan.md) for the final integration.
