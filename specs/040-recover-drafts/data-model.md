# EditorDraft · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| EditorDraft | `projectId`, `actorId`, `workflowId`, `parentRevision`, `generation`, `document`, `selectedId` |
| EditorDraft.generation | monotonic within the draft, only the acknowledged current generation can clear dirty state |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Edit 8 remains dirty and can be restored or discarded explicitly. |
| Refused or interrupted evidence | A comparison preserves both versions and offers reapplication or a separate copy. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Render saved, dirty, validating, saving, conflict and failed states. Keep the last saved revision separate. Confirm destructive navigation and restore focus after returning. Scope local recovery to actor, project and workflow. Persist edits independently of published history. Compare generation and parent before acknowledging any late save. See [implementation sequence](plan.md) for the final integration.
