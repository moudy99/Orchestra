# Answer · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Answer | `requestId`, `runId`, `questionId`, `expectedVersion`, `draftDigest`, `choice`, `feedback` |
| Answer.choice | approve or revise, with trimmed feedback required for revise and no unresolved decisions for approve |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One planning action is reserved and both replies identify it. |
| Refused or interrupted evidence | Q2 stays open, no action is reserved and the owner can still revise D2. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Decode a strict versioned command. Reject identity, permissions, unknown fields and unsafe versions. Derive the actor and project from the trusted session. Compare actor, project, run, open question, version and digest. Return denied, stale, incomplete or the next interview or plan intent keyed by run and question. See [implementation sequence](plan.md) for the final integration.
