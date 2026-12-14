# ExportPreview, RemovalIntent and PackageManifest · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ExportPreview | `runId`, `selectedIds`, `sourceDigests`, `redactions`, `manifestDigest`, `targetRef` |
| ExportPreview.manifestDigest | hash of the exact sanitized file inventory approved by the user |
| RemovalIntent | `projectId`, `runIds`, `expectedVersions`, `exclusiveIds`, `retainedIds`, `confirmationDigest` |
| RemovalIntent.exclusiveIds | only owned references with no surviving consumers after rechecking active leases |
| PackageManifest | `version`, `architecture`, `payloadDigests`, `hostPairs`, `registrationId`, `ownedPaths`, `protocol` |
| PackageManifest.ownedPaths | verified per-user Orchestra payload paths only, excluding T3 files and user history |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted and refused evidence | The expected observation for each story in the [contract](contracts/behavior.md). |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Plan steps 1, 4 and 7 produce the rules. Steps 2, 5 and 8 consume and enforce them. See [implementation sequence](plan.md) for the final integration.
