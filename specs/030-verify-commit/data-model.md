# WriteIntent · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| WriteIntent | `operationKey`, `leaseToken`, `parentSha`, `proposedTree`, `paths`, `checkEvidence`, `newHead` |
| WriteIntent.parentSha | full independently verified sole parent of the new commit, rechecked immediately before write |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Recovery adopts the same H1 exactly once with H0 as parent and the verified proposed tree. |
| Refused or interrupted evidence | No unverified revision is accepted and all pending user changes remain available. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Compare permitted paths, staged modes, unexpected deletions, proposed tree and actual check evidence. Require a changed tree. Reject secret-bearing files and unapproved tools. Record the operation key and expected tree before executing the single authorized local commit. Preserve hook policy. Inspect actual parent, tree and diff independently after success. See [implementation sequence](plan.md) for the final integration.
