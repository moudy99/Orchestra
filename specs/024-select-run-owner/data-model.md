# OwnerProof · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| OwnerProof | `hostBuild`, `serverBuild`, `owner`, `ownerVersion`, `capabilities`, `scenarios`, `verdict` |
| OwnerProof.verdict | supported, unsupported or inconclusive for the exact observed build pair |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | The answer schedules a single plan and the effect has one accountable owner. |
| Refused or interrupted evidence | The unsupported route stays disabled and a missing capability is named. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Turn the in-memory conformance cases into a reusable harness for atomic receipts, conditional writes, ordered scans, stop barriers, contention and restart. Prefer a proven durable T3 owner. Consider a local owner only with supported safe dispatch, lookup, cancellation, data access and trusted answers. Persist the selection per run and reject mid-run switches. See [implementation sequence](plan.md) for the final integration.
