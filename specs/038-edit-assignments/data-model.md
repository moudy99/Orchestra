# AssignmentDraft · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| AssignmentDraft | `roleId`, `stepId`, `displayName`, `systemPrompt`, `skillIds`, `permissions`, `primary`, `alternates` |
| AssignmentDraft.alternates | ordered distinct provider-instance and model pairs with no duplicate of the primary |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The scoring binding stays inherited and preview shows the effective instructions for each step. |
| Refused or interrupted evidence | An accessible error points to the affected control and the draft remains editable. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Represent role edits separately from step overrides. Keep undo history keyed by stable IDs. Resetting an override restores inheritance without mutating the base role. Add accessible controls for names, separate system text, ordered skill references, tool ceiling, report kind, primary model and editable fallback sequence. Preview inherited and resolved values. See [implementation sequence](plan.md) for the final integration.
