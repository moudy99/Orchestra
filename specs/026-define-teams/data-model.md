# WorkflowRevision, CompiledGraph and LibraryEntry · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| WorkflowRevision | `workflowId`, `revision`, `parent`, `schemaVersion`, `roles`, `assignments`, `edges`, `assetDigests`, `executionDigest` |
| WorkflowRevision.executionDigest | canonical hash of executable behavior and ordered assets excluding layout and display-only changes |
| CompiledGraph | `entryId`, `nodes`, `ports`, `bindings`, `conditions`, `joins`, `repeats`, `budgets`, `sourceMap` |
| CompiledGraph.repeats | each repeat has a positive finite counter, enforced increment, valid exit and visible exhaustion state |
| LibraryEntry | `projectId`, `workflowId`, `name`, `normalizedName`, `currentRevision`, `archived`, `expectedParent` |
| LibraryEntry.normalizedName | nonblank project-local comparison key after trimming, Unicode normalization and case folding |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The US1, US4 and US7 expected observations in the [contract](contracts/behavior.md). |
| Refused or interrupted evidence | The US2, US5 and US8 expected observations in the contract. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — WorkflowRevision feeds the compiler, CompiledGraph gates publication and LibraryEntry points a stable workflow identity at its current compiled revision. See [implementation sequence](plan.md).
