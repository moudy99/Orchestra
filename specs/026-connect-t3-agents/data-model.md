# HostTurn · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| HostTurn | `projectId`, `runId`, `operationKey`, `attemptId`, `threadRef`, `turnRef`, `requestedBinding`, `actualBinding` |
| HostTurn.turnRef | unique trusted correlation to a single host session and attempt |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Both thread identities and actual models are recorded and the report digest matches. |
| Refused or interrupted evidence | The run pauses for reconciliation and neither a repeated effect nor approval is accepted. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Use the supported interface proved by 001. Map project or compatible thread, workspace, allowed mode, separate prompt channel, brief, typed returns and model options. Fail preflight on unsupported guarantees. Translate host progress and terminal events with source identity. Account for host retries and schema corrections in one ledger. Map optional question responses to the trusted answer path only with actor proof. See [implementation sequence](plan.md) for the final integration.
