# RestartChoice · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| RestartChoice | `sourceRunId`, `mode`, `sourceRevision`, `selectedRevision`, `newBase`, `requestId`, `consentRef` |
| RestartChoice.mode | resume, retry-assignment, rerun-snapshot or start-latest with mutually exclusive eligibility |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One linked run uses revision 2 with fresh consent and the original remains immutable. |
| Refused or interrupted evidence | The affected option is blocked with a reason and no grant is reused. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Derive actions from terminal state, pause reason, effect reconciliation and available snapshots. Resume preserves cursor. Retry adds an attempt. Rerun and latest always request a different run ID. Compare selected revision and current capability inventory. Rebind permissions, provider and baseline explicitly. Reuse idempotent start for new runs and retain the predecessor link. See [implementation sequence](plan.md) for the final integration.
