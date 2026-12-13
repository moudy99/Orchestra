# WorkflowRevision · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| WorkflowRevision | `workflowId`, `revision`, `parent`, `schemaVersion`, `roles`, `assignments`, `edges`, `assetDigests`, `executionDigest` |
| WorkflowRevision.executionDigest | canonical hash of executable behavior and ordered assets excluding layout and display-only changes |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The new revision reflects one model override and layout alone preserves execution identity. |
| Refused or interrupted evidence | The prior version remains runnable and the invalid element is identified. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Keep parseTeam as the v1 boundary. Introduce an explicit editable v2 document with stable role and assignment IDs, role prompt references, ordered skills, output types, permission ceilings and model overrides. Resolve references before freezing. Preserve candidate order and guard meaningful defaults against accidental inheritance. Canonicalize unordered maps and separate presentation state. See [implementation sequence](plan.md) for the final integration.
