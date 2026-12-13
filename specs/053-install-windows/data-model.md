# PackageManifest · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| PackageManifest | `version`, `architecture`, `payloadDigests`, `hostPairs`, `registrationId`, `ownedPaths`, `protocol` |
| PackageManifest.ownedPaths | verified per-user Orchestra payload paths only, excluding T3 files and user history |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One action appears, the original chat works and my sessions and updater stay intact. |
| Refused or interrupted evidence | No registration or T3 file changes occur and a compatibility report explains the stop. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Validate package identity, supported build matrix, architecture, signature, hashes, available disk and approved registration contract. Include a bundled runtime only for the chosen local owner. Stage an independently versioned OrchestraSetup.exe payload under a user-owned location, run a read-only self-test and journal registration and activation. Require 052 if local bridging was selected. See [implementation sequence](plan.md) for the final integration.
