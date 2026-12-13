# ReportView · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ReportView | `projectId`, `runId`, `artifactId`, `producerId`, `parentIds`, `head`, `digest`, `availability` |
| ReportView.availability | verified, missing, changed, denied or unavailable without exposing foreign project identity |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The correct evaluation shows its role, revision, input links and verified identity. |
| Refused or interrupted evidence | No external action runs and missing, changed or denied evidence is clearly distinguished. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Resolve by project, run and linked artifact ID. Verify reader access and content hash at every open. Follow authorized parent links only and cap recursive traversal. Render inert Markdown with raw HTML, remote images and executable link schemes disabled. Show producing role, input references and current verification status. See [implementation sequence](plan.md) for the final integration.
