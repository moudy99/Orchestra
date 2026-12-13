# Artifact · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Artifact | `projectId`, `runId`, `visitId`, `assignmentId`, `artifactId`, `kind`, `parentIds`, `digest`, `byteLength` |
| Artifact.digest | SHA-256 over final bytes including line endings, immutable once linked |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Each visit opens its own verified bytes and prior links still work. |
| Refused or interrupted evidence | Unlinked bytes cannot count as complete and matching evidence can be linked once. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Render approved structured fields as inert Markdown. Map kind to a fixed filename, keep each visit separate and hash structured and rendered bytes independently. Use an owned root outside Git, server-generated IDs and exclusive staging. Flush and close, verify bytes, publish without overwriting and return a manifest candidate. See [implementation sequence](plan.md) for the final integration.
