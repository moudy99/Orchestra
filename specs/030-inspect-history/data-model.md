# ReportView, HistoryPage and RestartChoice · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ReportView | `projectId`, `runId`, `artifactId`, `producerId`, `parentIds`, `head`, `digest`, `availability` |
| ReportView.availability | verified, missing, changed, denied or unavailable without exposing foreign project identity |
| HistoryPage | `projectId`, `filterDigest`, `snapshotSequence`, `lastUpdated`, `runId`, `items`, `nextCursor` |
| HistoryPage.nextCursor | scoped to the project, filter and consistent listing ordered by last update then run ID |
| RestartChoice | `sourceRunId`, `mode`, `sourceRevision`, `selectedRevision`, `newBase`, `requestId`, `consentRef` |
| RestartChoice.mode | resume, retry-assignment, rerun-snapshot or start-latest with mutually exclusive eligibility |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The US1, US4 and US7 outcomes in the spec. |
| Refused or interrupted evidence | The US2, US5 and US8 outcomes in the spec. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — `read-report.ts` produces ReportView for `ReportView.tsx`. `history.ts` produces HistoryPage for `HistoryView.tsx`. `src/domain/restart.ts` derives RestartChoice and `src/application/restart.ts` acts on it. See [implementation sequence](plan.md) for the final integration.
