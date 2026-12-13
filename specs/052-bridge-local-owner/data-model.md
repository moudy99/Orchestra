# Frame · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Frame | `protocol`, `kind`, `correlationId`, `projectId`, `requestId`, `payload` |
| Frame.protocol | negotiate one supported major before any project access with a current-user authenticated session |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The original receipt and missing events are recovered without a second dispatch. |
| Refused or interrupted evidence | No project data is read and no work is scheduled. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Bound incoming messages before allocation. Decode four-byte little-endian length plus strict UTF-8 JSON up to 1 MiB. Test partial reads, combined frames, malformed encoding and truncated payloads. Require supported host bridging, a local-only per-user pipe, access checks and verified session identity. Recheck project authorization per request, revoke streams on disconnect and transfer artifacts by bounded ID reads. See [implementation sequence](plan.md) for the final integration.
