# Journey, FinalIndex and ViewCursor · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Journey | `runId`, `snapshotId`, `members`, `commitChain`, `groupIds`, `finalRequest` |
| Journey.members | frozen at start from the pinned snapshot, unique and non-empty, unchanged by later library edits |
| Journey ledgers | issues stay in the 024 review ledger and defect record, review and QA counts in the correction ledger, criteria in the approved scope. The journey references them and does not copy them |
| Journey.finalRequest | set once when a clear visit finalizes its head, a repeat replays |
| Journey.groupIds | one frozen group per testing visit, with all required members attributed to the same head |
| FinalIndex | `runId`, `scopeDigest`, `head`, `criterionOutcomes`, `artifacts`, `issues`, `usage`, `limitations` |
| FinalIndex.artifacts | all required linked IDs and digests verified against the pinned snapshot and latest head |
| ViewCursor | `projectId`, `runId`, `sequence`, `version`, `activeAttempts`, `openQuestion`, `head` |
| ViewCursor.sequence | last contiguous committed sequence for this run, no advance across a gap |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted and refused evidence | The expected observation for each story in the [contract](contracts/behavior.md). |

Keep identifiers opaque and stable across display changes. Record the schema version at serialization. Validate required fields, preserve meaningful order and reject unsupported variants. Store only the minimum safe evidence for FR-013. Missing and intentionally empty are distinct.

**Producer and consumer** — [Plan](plan.md) steps 1, 4 and 7 produce these rules. Steps 2, 5 and 8 enforce them.
