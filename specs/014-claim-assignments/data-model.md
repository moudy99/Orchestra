# Attempt · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Attempt | `operationKey`, `attemptId`, `claimToken`, `visitId`, `assignmentId`, `externalId`, `status` |
| Attempt.status | pending, claimed, sending, acknowledged, uncertain or settled with forward-only transitions, except release to pending from claimed or from sending proven unsent |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One attempt obtains the claim and one provider request is observed. |
| Refused or interrupted evidence | The operation is marked uncertain and zero blind resends occur. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Describe the accepted, rejected, result and uncertain outcomes. Pass a scoped assignment and stable effect key. Inject a fake dispatcher with controlled delivery and a call counter. Claim one intent conditionally, recheck the barrier and grants, record sending, dispatch outside the transaction and persist the external reference when available. See [implementation sequence](plan.md) for the final integration.
