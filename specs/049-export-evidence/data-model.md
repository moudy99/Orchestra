# ExportPreview · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ExportPreview | `runId`, `selectedIds`, `sourceDigests`, `redactions`, `manifestDigest`, `targetRef` |
| ExportPreview.manifestDigest | hash of the exact sanitized file inventory approved by the user |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The manifest matches the exported bytes and contains only approved relative references. |
| Refused or interrupted evidence | No unapproved bundle is created and a new preview is required. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Allowlist public summary fields and selected reports. Remove account state, prompts, credentials, source and private paths by default. List omissions and unknown usage honestly. Reauthorize, verify each source hash, render sanitized relative names and bind preview to an immutable manifest. Recheck before exclusive staging and publication. See [implementation sequence](plan.md) for the final integration.
