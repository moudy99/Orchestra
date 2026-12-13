# Fallback · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Fallback | `assignmentId`, `attemptId`, `reason`, `usedPairs`, `remainingPairs`, `inputDigests`, `effectKey` |
| Fallback.reason | only a confirmed quota or rate-limit refusal with known effect state permits selection |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One new attempt receives the same approved input digests and the change is attributed. |
| Refused or interrupted evidence | No alternate receives data and the run shows the precise recovery action. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Translate trusted provider signals into typed capacity, permission, cancellation, incompatible input, uncertain delivery or unknown failure. Do not infer capacity from free-form report text. Scan the pinned ordered candidates once, skipping previously used instance and model pairs. Require compatible capabilities, permitted destination and remaining budget. Preserve the logical effect key. See [implementation sequence](plan.md) for the final integration.
