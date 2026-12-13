# Contribution · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Contribution | `desktopBuild`, `serverBuild`, `projectId`, `threadId`, `surfaceId`, `registered`, `disposeHandle` |
| Contribution.surfaceId | one approved contribution for each supported host surface with idempotent disposal |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One action is present and the original text, focus, attachments and model survive. |
| Refused or interrupted evidence | Ordinary chat still works and no alternate frontend is installed. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Require a positive 001 registration verdict for the connected pair. Bind registration and disposal through the supported contribution contract. Prevent duplicate listeners across remount and project changes. Expose keyboard accessible Off, Choosing and Ready states beside model controls. Scope opt-in to the current project and thread. Preserve host-owned draft and provider selection. See [implementation sequence](plan.md) for the final integration.
