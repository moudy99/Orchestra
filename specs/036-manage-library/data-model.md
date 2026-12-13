# LibraryEntry · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| LibraryEntry | `projectId`, `workflowId`, `name`, `normalizedName`, `currentRevision`, `archived`, `expectedParent` |
| LibraryEntry.normalizedName | nonblank project-local comparison key after trimming, Unicode normalization and case folding |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The picker lists one restored copy with the same identity and old runs show their original names. |
| Refused or interrupted evidence | The current revision survives and I can compare changes or save a separate copy. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Define lifecycle rules and name conflicts, including restore collisions. Protect the starter from in-place changes. A duplicate receives a new workflow identity and preserved role references. Use expected parent when publishing, compile the revision and atomically update the project index. Return conflict details without overwriting either draft. Archive referenced items instead of deleting history. See [implementation sequence](plan.md) for the final integration.
