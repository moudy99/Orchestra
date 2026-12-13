# Defect · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Defect                          | `canonicalId`, `sourceAliases`, `criterionId`, `head`, `reproduction`, `decision`, `rationale`, `evidence`                      |
| Defect.decision                 | valid, invalid or unresolved with a reason and references to original observations                                              |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | One required defect references both reproductions and the rejection retains its rationale.                                      |
| Refused or interrupted evidence | The ambiguous items stay unresolved and completion is blocked.                                                                  |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Index every occurrence by source report and local ID. Link aliases only with compatible criterion, failing behavior and reproduction. Keep conflicting matches open. Require one disposition per canonical issue and exact coverage of source observations. Route every valid defect regardless of severity. An unresolved item takes precedence over clearing. See [implementation sequence](plan.md) for the final integration.
