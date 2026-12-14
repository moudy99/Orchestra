# ChatActivity, VisitView and ProjectSettings · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ChatActivity | `threadId`, `visitId`, `attemptId`, `roleName`, `requestedModel`, `actualModel`, `questionId`, `artifactRef` |
| ChatActivity.actualModel | verified binding for this attempt or an explicit unknown label |
| VisitView | `runId`, `nodeId`, `visitId`, `attemptIds`, `round`, `head`, `elapsedMs`, `remainingBudget`, `allowedActions` |
| VisitView.visitId | unique per arrival even for repeated nodes, stable across reconnects |
| ProjectSettings | `projectId`, `revision`, `defaultTeamId`, `roleBindings`, `grantRefs`, `budgets`, `retentionChoice` |
| ProjectSettings.revision | optimistic version for project-local preferences, never an authority to widen an existing run |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The US1, US4 and US7 expected observations in the [contract](contracts/behavior.md). |
| Refused or interrupted evidence | The US2, US5 and US8 expected observations in the contract. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — `ChatActivity.tsx` and `QuestionCard.tsx` consume ChatActivity. `views.ts` and `WorkflowView.tsx` produce and consume VisitView. `settings.ts` and `update-settings.ts` produce ProjectSettings. See [implementation sequence](plan.md).
