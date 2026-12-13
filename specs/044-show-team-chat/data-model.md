# ChatActivity · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ChatActivity | `threadId`, `visitId`, `attemptId`, `roleName`, `requestedModel`, `actualModel`, `questionId`, `artifactRef` |
| ChatActivity.actualModel | verified binding for this attempt or an explicit unknown label |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The current attempt remains selected and each tester retains its own history and final response. |
| Refused or interrupted evidence | The stale action closes without another answer and my scroll and unsent feedback survive. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Render ordered role activity and concise handoff cards. Distinguish requested and verified model. Show parallel badges, fallback reason and trusted thread links. Never expose private reasoning. Display draft differences, unresolved blockers, approve and revise actions. Use the shared question ID, digest and expected version. Preserve feedback during conflict. See [implementation sequence](plan.md) for the final integration.
