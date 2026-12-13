# Submission · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Submission | `projectId`, `threadId`, `workflowRevision`, `draftGeneration`, `requestId`, `attachmentRefs`, `consentRef` |
| Submission.draftGeneration | only the submitted generation may be cleared by its matching accepted receipt |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One run starts, ordinary chat receives no duplicate and only the submitted draft clears after acceptance. |
| Refused or interrupted evidence | No work starts against the wrong project and unsent edits remain recoverable. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Display pinned workflow, fallback destinations, grant summary, workspace and unresolved warnings. Require explicit confirmation. Preserve multiline and composition-key behavior. Issue one stable request key and choose exactly one supported delivery path. Recheck grant, project, selected revision and attachment identity at acceptance. Resolve unknown responses by receipt. See [implementation sequence](plan.md) for the final integration.
