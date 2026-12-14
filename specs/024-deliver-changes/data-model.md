# Workspace, WriteIntent and ReviewRound · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Workspace | `repositoryKey`, `runId`, `workspaceId`, `expectedParent`, `allowedPaths`, `leaseToken`, `owner` |
| Workspace.leaseToken | one current exclusive grant per canonical writable workspace, fenced against stale owners |
| WriteIntent | `operationKey`, `leaseToken`, `parentSha`, `proposedTree`, `paths`, `checkEvidence`, `newHead` |
| WriteIntent.parentSha | full independently verified sole parent of the new commit, rechecked immediately before write |
| ReviewRound | `baseline`, `head`, `priorAcceptedIds`, `findings`, `rechecks`, `scoreArtifactId`, `roundId` |
| ReviewRound.rechecks | one evidence-backed disposition for every previously required unresolved issue on the current head |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The US1, US4 and US7 expected observations in the [contract](contracts/behavior.md). |
| Refused or interrupted evidence | The US2, US5 and US8 expected observations in the contract. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — Workspace leases the commit, WriteIntent supplies the reviewed head and ReviewRound gates testing. See [implementation sequence](plan.md).
