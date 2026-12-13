# Start · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Start | Command fields `requestId`, `threadId`, `workflowId`, `revision`, `expectedHead` and `inputRefs` (artifact ID and digest). `projectId` and the actor come from the trusted context. `snapshotDigest` and the frozen snapshot come from the published revision, never from the caller. Grants are resolved by later dispatch specs, not by the start command. |
| Start.requestId | unique per project and authenticated actor, bound to the canonical command digest |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | One run pins revision 3 and H0 with one pending interview. |
| Refused or interrupted evidence | The original run stays unchanged and a conflict explains why a new key is needed. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Reject unknown fields and unverified attachments. Normalize object key order, preserve ordered arrays, reject nonfinite values and hash the versioned request. Resolve revision, bindings, skill and prompt digests, consent, budgets, workspace and trusted actor. Use one fake transaction for receipt, immutable snapshot, initial event and interview intent. See [implementation sequence](plan.md) for the final integration.
