# Settlement · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Settlement                      | `operationKey`, `attemptId`, `sourceEventId`, `expectedVersion`, `artifactIds`, `outcome`                                       |
| Settlement.sourceEventId        | bound to the verified event digest and current attempt                                                                          |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | One settlement and one legal next intent exist.                                                                                 |
| Refused or interrupted evidence | No next work opens and staged evidence is recoverable.                                                                          |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Classify the delivery against the trusted mapping, validate the report contract, resolve input parents and stage verified artifacts without holding a transaction open. Evaluate eligibility again against current head, attempt, barrier and required evidence. Return a legal outcome or quarantine reason. Never accept a model-supplied next cursor. See [implementation sequence](plan.md) for the final integration.
