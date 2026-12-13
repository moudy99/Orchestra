# Barrier · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Barrier                         | `runId`, `version`, `actorId`, `requestId`, `mode`, `unsettledKeys`, and `resumed` intents recorded by the committing resume |
| Barrier.mode                    | pausing, paused, cancelling or cancelled. Nothing leaves cancel. A writer found after the commit returns paused or cancelled to pausing or cancelling |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | Completed evidence is retained and only missing eligible work resumes.                                                          |
| Refused or interrupted evidence | No new work is scheduled and cancellation completes only after effects are reconciled.                                          |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Define allowed transitions and idempotent responses for repeated controls. Require owner authority and expected version. Cancellation dominates pause and prevents later resume. Commit the barrier before requesting external stops. Collect acknowledgements by key. Revalidate lease, grants, budget, pending questions and head before resuming the verified cursor. See [implementation sequence](plan.md) for the final integration.
