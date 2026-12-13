# Evaluation · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Evaluation | `reviewId`, `head`, `expectedIds`, `scores`, `reasons`, `requiredIds` |
| Evaluation.scores | one finite number from 0 through 10 per expected ID, no rounding before comparison |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One batch contains only R2 and R3 in review order and R1 stays visible. |
| Refused or interrupted evidence | No correction or tester group opens and the missing evidence is identified. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Require a score and nonblank rationale with an evidence reference per ID. Test 0, 5, 5.1, 10, negative, over 10 and nonnumeric values. Extract exact coverage without breaking the existing simulator. Delete each received ID from the expected set once. Filter in original order with strict greater-than-five. Only an explicitly empty review permits an empty score set. See [implementation sequence](plan.md) for the final integration.
