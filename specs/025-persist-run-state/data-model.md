# JournalVersion · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| JournalVersion | `ownerId`, `ownerVersion`, `schemaVersion`, `projectId`, `runId`, `version`, `sequence` |
| JournalVersion.schemaVersion | supported ordered migration version with explicit upgrade and verified restore paths |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Restart restores the same receipt, cursor, counters and exactly one intent. |
| Refused or interrupted evidence | Writes stop and the last verified state remains recoverable. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Use the shared owner contract against the selected real adapter. Exercise two writers, rollback, lost notifications, missing artifact, version conflict and restore from a consistent backup. Implement only the approved authority behind the journal port. For T3 prove scoped entries and atomic transactions. For the local option use SQLite foreign keys, ordered migrations, unique receipt and effect keys and a writer transaction. Never install both. See [implementation sequence](plan.md) for the final integration.
