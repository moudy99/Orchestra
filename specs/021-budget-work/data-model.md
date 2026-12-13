# Budget · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Budget | `runId`, `visitId`, `activeIntervals`, `visitCount`, `attemptCount`, `stepMinutes`, `runMinutes` |
| Budget.visitCount | one charge per newly opened visit including interview and repeat, maximum 100 in the starter |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The visit counts once and overlapping active time is counted once for the run. |
| Refused or interrupted evidence | No further work starts and the exhausted allowance is displayed. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Use trusted elapsed intervals in milliseconds. Sum their union for run time, exclude explicit human waits, preserve elapsed step time across fallbacks and reject invalid clock movement. Check the frozen limits before each opening and dispatch. Pause at the 30-minute step or 240-minute active-run boundary for the starter. Track invocation count separately from visit count. See [implementation sequence](plan.md) for the final integration.
