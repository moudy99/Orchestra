# Workspace · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Workspace | `repositoryKey`, `runId`, `workspaceId`, `expectedParent`, `allowedPaths`, `leaseToken`, `owner` |
| Workspace.leaseToken | one current exclusive grant per canonical writable workspace, fenced against stale owners |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One owned workspace opens at H0 and the original file remains byte-identical. |
| Refused or interrupted evidence | The competing write is refused and existing work is preserved. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Resolve top level, common directory, worktree registry, porcelain status and full HEAD by argument vectors with explicit cwd. Reject redirected or ambiguous roots. Choose exactly one approved host or local worktree manager. Persist intent and acquire the scoped lease before creation. Verify ownership, branch identity and actual parent before handing over. See [implementation sequence](plan.md) for the final integration.
