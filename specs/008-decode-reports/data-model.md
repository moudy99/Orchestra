# Report · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Report | `kind`, `schemaVersion`, `runId`, `visitId`, `assignmentId`, `attemptId`, `eventId`, `snapshotDigest`, `head`, `parentDigests`, `requestedModel`, `actualModel`, `startedAt`, `finishedAt`, `status`, `payload` |
| Report.kind | exactly requirements, plan, implementation, review, scores, test, bugs or final at version 1 |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One empty review is accepted and remains distinguishable from no report. |
| Refused or interrupted evidence | The offending field is identified and zero results from that batch advance. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Use strict discriminated schemas. Parse criteria and unresolved items, tasks and dependencies, commit evidence, findings and rechecks, scored reasons, tester coverage, defect decisions or criterion outcomes according to kind. Represent the eight variants as plain values. Reject duplicate business IDs, nonfinite scores and scores outside 0–10, missing required collections and invalid dispositions. Keep empty findings legal. See [implementation sequence](plan.md) for the final integration.
