# RemovalIntent · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| RemovalIntent | `projectId`, `runIds`, `expectedVersions`, `exclusiveIds`, `retainedIds`, `confirmationDigest` |
| RemovalIntent.exclusiveIds | only owned references with no surviving consumers after rechecking active leases |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Only its exclusive owned evidence is removed and the shared artifact still verifies. |
| Refused or interrupted evidence | Cleanup stops before touching protected files and the changed inventory is shown. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Partition active, referenced, unknown and exclusively owned records. Preserve worktrees, user files, exports and other project roots. Require explicit confirmation tied to the preview. Recheck membership, version, activity and reference counts. Tombstone eligible records before unlinking only verified owned paths. Journal progress for interrupted cleanup. See [implementation sequence](plan.md) for the final integration.
