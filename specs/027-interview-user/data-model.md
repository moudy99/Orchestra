# Draft · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Draft | `draftId`, `parentDigest`, `goal`, `criteria`, `assumptions`, `exclusions`, `unresolved`, `questionId` |
| Draft.criteria | unique stable IDs with an observable expected result and preserved history across revisions |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | D2 shows the new criterion, what changed and no repeated question about uniqueness. |
| Refused or interrupted evidence | D2 remains current and no approval or planning action is accepted. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Distinguish answered items, unresolved decisions and explicit assumptions. Compare criteria by stable ID and produce added, changed and removed sets. Keep questions for the user separate from agent reports. Provide the Analyst with the original request, allowed context and prior answers. Persist requirements.md per visit. Atomically supersede the previous question when the new draft is linked. See [implementation sequence](plan.md) for the final integration.
