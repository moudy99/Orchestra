# Plan · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| Plan | `planId`, `scopeDigest`, `expectedParent`, `criterionIds`, `requiredIssueIds`, `tasks`, `verification`, `rollback` |
| Plan.tasks | unique task IDs with existing acyclic prerequisites, authorized paths and criterion references |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Each criterion is mapped, R1 is required once and advisory R2 is visible outside required work. |
| Refused or interrupted evidence | The prior plan and approved draft survive and implementation remains blocked. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-004. A missing value and an intentionally empty collection are distinct.

**Producer and consumer** — Decode task IDs, allowed paths, dependencies, expected outcomes and verification instructions. Require parent and scope hashes and keep planned commands inert. Check exact correction coverage and complete criterion coverage, including explicit carried-forward evidence. Topologically order with stable tie-breaking and report a concrete cycle or missing dependency. See [implementation sequence](plan.md) for the final integration.
