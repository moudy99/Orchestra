# OwnerProof, JournalVersion and Frame · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| OwnerProof | `hostBuild`, `serverBuild`, `owner`, `ownerVersion`, `capabilities`, `scenarios`, `verdict` |
| OwnerProof.verdict | supported, unsupported or inconclusive for the exact observed build pair |
| JournalVersion | `ownerId`, `ownerVersion`, `schemaVersion`, `projectId`, `runId`, `version`, `sequence` |
| JournalVersion.schemaVersion | supported ordered migration version with explicit upgrade and verified restore paths |
| Frame | `protocol`, `kind`, `correlationId`, `projectId`, `requestId`, `payload` |
| Frame.protocol | negotiate one supported major before any project access with a current-user authenticated session |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One plan and one accountable owner for the effect. Restart restores the same receipt, cursor, counters and exactly one intent. A reconnect recovers the original receipt and missing events without a second dispatch. |
| Refused or interrupted evidence | The unsupported route stays disabled with a named capability. Journal writes stop and the last verified state remains recoverable. A refused connection reads no project data and schedules no work. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — The owner harness produces OwnerProof and `select-owner` persists one selection per run. Only the approved journal authority writes JournalVersion. The local bridge decodes Frame with bounds before allocation. See [implementation sequence](plan.md) for the final integration.
