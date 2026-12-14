# HostTurn, Draft and Plan · data and invariants

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Behavior](contracts/behavior.md)

| Record | Definition |
| --- | --- |
| HostTurn | `projectId`, `runId`, `operationKey`, `attemptId`, `threadRef`, `turnRef`, `requestedBinding`, `actualBinding` |
| HostTurn.turnRef | unique trusted correlation to a single host session and attempt |
| Draft | `draftId`, `goal`, `criteria`, `assumptions`, `unresolved`. The published question carries the draft digest, and changes are computed against the previous draft |
| Draft.criteria | unique stable IDs with an observable expected result and preserved history across revisions |
| Plan | `planId`, `scopeDigest`, `expectedParent`, `tasks`, `rollback`. Each task carries its own `verification`. Criterion and required issue IDs come from the approved scope (PlanScope), not the plan |
| Plan.tasks | unique task IDs with existing acyclic prerequisites, authorized paths and criterion references |
| Provenance | Bind to the authorized project and original subject before accepting the observation. Do not infer authority from display text. |
| Accepted evidence | Both thread identities and actual models are recorded and the report digest matches. D2 shows the new criterion, what changed and no repeated question. Each criterion is mapped, R1 is required once and advisory R2 is visible outside required work. |
| Refused or interrupted evidence | The run pauses for reconciliation and neither a repeated effect nor approval is accepted. D2 remains current and no approval or planning action is accepted. The prior plan and approved draft survive and implementation remains blocked. |

Keep identifiers opaque and stable across display changes. Record the schema version at the serialization boundary. Validate required fields before use, preserve ordering where meaningful and reject unsupported variants. Store only the minimum safe evidence for FR-013. A missing value and an intentionally empty collection are distinct.

**Producers and consumers** — The assignment and events adapters produce HostTurn from trusted host events, and the T3 entrypoint reconciles it with the selected journal. The Analyst's revisions produce Draft, which the trusted answer path approves or revises. Planner output decodes into Plan, which is recorded only with full coverage. See [implementation sequence](plan.md) for the final integration.
