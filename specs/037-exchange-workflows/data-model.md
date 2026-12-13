# PortableTeam · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| PortableTeam | `schemaVersion`, `workflow`, `assets`, `assetDigests`, `roleDefaults`, `requiredCapabilities` |
| PortableTeam.assets | unique relative logical IDs with declared content hashes, no absolute paths or credential material |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The draft retains the graph and asset digests while local provider access needs rebinding. |
| Refused or interrupted evidence | The invalid field is identified and no existing workflow changes. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Decode one size-bounded JSON document. Validate the version, exact fields, referenced asset hashes and unique logical names. Reject path traversal, links and executable conditions. Export an allowlist of revision content only. Strip machine identity, grants, history, local paths and authentication. Import as an untrusted new draft and compile before publish. See [implementation sequence](plan.md) for the final integration.
