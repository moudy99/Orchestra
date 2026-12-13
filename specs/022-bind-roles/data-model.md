# Binding · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Binding | `roleId`, `assignmentId`, `promptDigest`, `skillDigests`, `instanceId`, `model`, `options`, `grantId` |
| Binding.skillDigests | ordered immutable digests of only the selected permitted skill files |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Each assignment displays its own effective model, prompt source and allowed tools. |
| Refused or interrupted evidence | The unmet capability is visible and no project context is sent. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Read a supplied capability inventory. Resolve instance and model by stable IDs and supported options. Reject missing model slots, unknown options and unresolved bindings. Apply assignment overrides over role defaults. Intersect project policy, user grants, host capabilities, role ceiling and skill requirements. Never promote brief text to a system prompt. See [implementation sequence](plan.md) for the final integration.
