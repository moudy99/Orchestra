# EditorDraft, Contribution and Submission · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| EditorDraft | `projectId`, `actorId`, `workflowId`, `parentRevision`, `generation`, `document`, `selectedId` |
| EditorDraft.generation | monotonic within the draft, only the acknowledged current generation can clear dirty state |
| Contribution | `desktopBuild`, `serverBuild`, `projectId`, `threadId`, `surfaceId`, `registered`, `disposeHandle` |
| Contribution.surfaceId | one approved contribution for each supported host surface with idempotent disposal |
| Submission | `projectId`, `threadId`, `workflowRevision`, `draftGeneration`, `requestId`, `attachmentRefs`, `consentRef` |
| Submission.draftGeneration | only the submitted generation may be cleared by its matching accepted receipt |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The US1, US4 and US7 expected observations in the [contract](contracts/behavior.md). |
| Refused or interrupted evidence | The US2, US5 and US8 expected observations in the contract. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — `EditorPage.tsx` and `recover-draft.ts` produce EditorDraft. `surface.ts` and `OrchestraAction.tsx` produce Contribution. `StartReview.tsx` and `submit.ts` produce Submission. See [implementation sequence](plan.md).
