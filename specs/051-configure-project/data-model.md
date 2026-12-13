# ProjectSettings · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| ProjectSettings | `projectId`, `revision`, `defaultTeamId`, `roleBindings`, `grantRefs`, `budgets`, `retentionChoice` |
| ProjectSettings.revision | optimistic version for project-local preferences, never an authority to widen an existing run |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | New P runs preview the new choices while Q and historical runs retain their original values. |
| Refused or interrupted evidence | New disclosure is prevented and the user sees which binding needs attention. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Validate defaults against the authorized project catalog, finite caps and supported capabilities. Resolve effective settings from project, role and explicit step choices under the grant ceiling. Save with an expected version and opaque credential references only. Apply new defaults to future starts. Revalidate reduced grants immediately before pending work. See [implementation sequence](plan.md) for the final integration.
