# Handoff · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record                          | Definition                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Handoff                         | `projectId`, `runId`, `assignmentId`, `grantId`, `artifactIds`, `parentDigests`, `destination`                                  |
| Handoff.artifactIds             | ordered allowlist of unique linked artifacts for this project, role and destination                                             |
| Provenance                      | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence               | Only R1 is required work and the shared scope digest matches the approved draft.                                                |
| Refused or interrupted evidence | Zero external bytes are returned and the run identifies the broken reference.                                                   |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Intersect explicit input mappings with project grants, role needs and destination policy. Distinguish advisory context from actionable IDs. Reject unknown or missing required parents. Resolve IDs under the owned root, reject redirected components and verify final bytes against the manifest before returning content. Exercise directory junctions, missing files and substitution. See [implementation sequence](plan.md) for the final integration.
