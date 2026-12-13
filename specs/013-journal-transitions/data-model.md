# Transition · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Transition                      | `runId`, `expectedVersion`, `requestKey`, `events`, `nextState`, `intents`, `receipt`                                           |
| Transition.expectedVersion      | safe nonnegative integer equal to the current row version at commit                                                             |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | Version 5 ends at event 11 with exactly one receipt and action.                                                                 |
| Refused or interrupted evidence | No partial cursor, event, counter or reservation becomes visible.                                                               |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Declare read and compare-and-commit operations over plain records. Scope request receipts to project and actor. Keep effect execution outside the callback. Fold accepted events deterministically. Increment version once per commit and sequence once per event. Record the old cursor and next intents in the same compare-and-set. See [implementation sequence](plan.md) for the final integration.
