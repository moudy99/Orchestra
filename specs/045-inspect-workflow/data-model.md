# VisitView · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| VisitView | `runId`, `nodeId`, `visitId`, `attemptIds`, `round`, `head`, `elapsedMs`, `remainingBudget`, `allowedActions` |
| VisitView.visitId | unique per arrival even for repeated nodes, stable across reconnects |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Prior evidence stays selected while both views agree on active work, head and remaining limits. |
| Refused or interrupted evidence | The blocker names the outstanding assignment and no new action is sent. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Project frozen labels, actual edges taken, active assignments, join counts, charged budgets and permitted commands. Link question and artifact IDs to the same committed version. Render path and keyboard list from the same snapshot. Separate selected history from current position. Offer authorized pause, resume, cancel and targeted retry with pending and refusal states. See [implementation sequence](plan.md) for the final integration.
