# Qualification · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Qualification | `candidateDigest`, `desktopBuild`, `serverBuild`, `owner`, `caseResults`, `evidenceRefs`, `limitations`, `decision` |
| Qualification.caseResults | one attributable verdict for each A01 through A25 on the claimed pairing, with explicit live versus simulated provenance |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The build pair has attributable evidence for every required outcome and a documented rollback. |
| Refused or interrupted evidence | The pairing stays unqualified and identifies the failing case and recovery owner. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Index all 25 acceptance cases and the authorized pilot by exact host pair and package digest. Require access, spending, workspace and rollback approvals before any real activity. Verify evidence links, scope, observed build identities, consent and cleanup. Reject missing or stale evidence and distinguish incompatible from untested. Require 052 evidence when applicable. See [implementation sequence](plan.md) for the final integration.
