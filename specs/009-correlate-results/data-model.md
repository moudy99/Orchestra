# Delivery · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Delivery | `runId`, `visitId`, `assignmentId`, `attemptId`, `sourceId`, `eventId`, `head`, `inputDigests`, `actualBinding` |
| Delivery.eventId | unique within trusted source and attempt, repeated content must match its stored digest |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One result is eligible for acceptance and the second delivery returns the existing disposition. |
| Refused or interrupted evidence | It is classified as stale with zero progress on H2. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Decode the provider event independently of its payload and look up the trusted dispatch mapping by source and external reference. Treat self-reported model identity as unverified. Compare the entire assignment tuple, active head where required and ordered parent digests. Distinguish current, duplicate, conflicting replay, stale and unattributed. See [implementation sequence](plan.md) for the final integration.
