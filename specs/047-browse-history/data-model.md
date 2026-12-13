# HistoryPage · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| HistoryPage | `projectId`, `filterDigest`, `snapshotSequence`, `lastUpdated`, `runId`, `items`, `nextCursor` |
| HistoryPage.nextCursor | scoped to the project, filter and consistent listing ordered by last update then run ID |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Both runs remain reachable once with pinned names and the prior filters restored. |
| Refused or interrupted evidence | The unavailable state is visible and no other project’s results are shown. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Project workflow revision, initiator, start, duration, status, current head, roles and reported usage. Keep unknown cost separate from zero. Scope all filters and pagination to authorized data. Render read-only details and restore filters, list position and selection on Back. Distinguish empty results, inaccessible projects and missing artifacts. See [implementation sequence](plan.md) for the final integration.
