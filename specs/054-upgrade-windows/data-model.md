# Upgrade · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Upgrade | `oldVersion`, `newVersion`, `hostPair`, `schemaVersion`, `backupRef`, `stage`, `activePayload` |
| Upgrade.stage | detected, staged, quiesced, backed-up, migrated, activated, verified or recovery-required |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One contribution remains and every retained report opens with its original digest. |
| Refused or interrupted evidence | New work is suspended and recoverable data and ordinary chat are preserved. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Invalidate stale host proof on reconnect, acquire a lifecycle lock and quiesce owned work. Reconcile any uncertain writer before permitting data changes. Verify an openable consistent backup. Apply ordered migrations once, atomically switch the payload reference and record each stage. Restore old data only when no newer writes would be lost. See [implementation sequence](plan.md) for the final integration.
