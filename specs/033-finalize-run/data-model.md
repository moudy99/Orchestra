# FinalIndex · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| FinalIndex | `runId`, `scopeDigest`, `head`, `criterionOutcomes`, `artifacts`, `issues`, `usage`, `limitations` |
| FinalIndex.artifacts | all required linked IDs and digests verified against the pinned snapshot and latest head |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One final report links each criterion, commit, test, advisory, rejected bug, model switch and limitation. |
| Refused or interrupted evidence | Completion pauses without a false success and identifies the missing proof. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Reconcile all criteria, review clearance, tester membership, issue dispositions and unsettled operations. Reject missing verification even when the summary claims success. Render final-report.md and a machine-readable index from verified facts. Link the immutable outputs and terminal event atomically under a stable finalization key. See [implementation sequence](plan.md) for the final integration.
