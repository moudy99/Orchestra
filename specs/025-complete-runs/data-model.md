# Journey, FinalIndex and ViewCursor · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Journey | `runId`, `snapshotId`, `members`, `commitChain`, `groupIds`, `finalRequest` |
| Journey.members | frozen at start from the pinned snapshot, unique and non-empty, unchanged by later library edits |
| Journey ledgers | issues stay in the 024 review ledger and defect record, review and QA counts in the correction ledger, criteria in the approved scope. The journey references them and does not copy them |
| Journey.finalRequest | set once when a clear visit finalizes its head, a repeat replays |
| Journey.groupIds | one frozen group per testing visit, with all required members attributed to the same head |
| FinalIndex | `schemaVersion`, `runId`, `scopeDigest`, `head`, `commits`, `criterionOutcomes`, `artifacts`, `issues` (fixed with recheck, rejected with rationale), `advisories`, `switches`, `usage`, `limitations` |
| FinalIndex.artifacts | every required tester report and accepted-issue recheck, by linked ID and digest, each verified readable at completion. Usage is `null` when the host reports none and renders as unknown |
| Terminal | `runId`, `head`, `key` (`complete:<head>`), `claim`, `report` and `proofs`. Written once with its intent. A repeat with the same claim replays and a different claim conflicts. Later evidence loss only marks references unavailable |
| ViewCursor | The journal `RunState` folded from committed events: `projectId`, `runId`, `sequence` (the revision every view shares), `cursor` (current step), `question` (open question), `pending` (active attempts) and `counters`. `version` is the snapshot's commit version. The commit head stays in the Journey |
| ViewCursor.sequence | last contiguous committed sequence for this run, no advance across a gap. An exact repeat is ignored. A different payload at a sequence applied since the last snapshot, an expired range or a buffer overflow holds the view until a snapshot at or past both that sequence and the published revision replaces it. A snapshot carries no event digests, so a different payload at or below the snapshot is ignored |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted and refused evidence | The expected observation for each story in the [contract](contracts/behavior.md). |

Keep identifiers opaque and stable across display changes. Record the schema version at serialization. Validate required fields, preserve meaningful order and reject unsupported variants. Store only the minimum safe evidence for FR-013. Missing and intentionally empty are distinct.

**Producer and consumer** — [Plan](plan.md) steps 1, 4 and 7 produce these rules. Steps 2, 5 and 8 enforce them.
