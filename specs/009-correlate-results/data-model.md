# Delivery · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Delivery | `sourceId`, `eventId`, `externalRef` and `digest` from the trusted envelope, plus the decoded report or a safe invalid path. The claimed `runId`, `visitId`, `assignmentId`, `attemptId`, `head`, ordered `parentDigests` and `actualModel` are read from the report and compared with the Dispatch. |
| Dispatch | Trusted mapping looked up by project, `sourceId` and `externalRef`: run, visit, assignment, attempt, active head, ordered parent digests and whether the attempt is still active. |
| Disposition record | One per project, `sourceId` and `eventId`: payload digest and the disposition (current, stale or invalid) with its subject. Only deliveries matching a trusted dispatch are recorded. Unattributed deliveries are never recorded, so they can be attributed once a matching dispatch exists. |
| Delivery.eventId | unique within project and trusted source. Repeated content must match the stored digest, or the delivery is a conflict. |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One result is eligible for acceptance and the second delivery returns the existing disposition. |
| Refused or interrupted evidence | It is classified as stale with zero progress on H2. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Decode the provider event independently of its payload and look up the trusted dispatch mapping by source and external reference. Treat self-reported model identity as unverified. Compare the entire assignment tuple, active head where required and ordered parent digests. Distinguish current, duplicate, conflicting replay, stale and unattributed. See [implementation sequence](plan.md) for the final integration.
