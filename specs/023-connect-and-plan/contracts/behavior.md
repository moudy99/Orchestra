# Connection, scope and plan contract · 023-connect-and-plan

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W06a, W07a and W07b. It does not assert a public T3 API. The authoritative rules for `HostTurn.turnRef`, `Draft.criteria` and `Plan.tasks` are in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | two read-only roles use different verified bindings | the second receives the first report | both thread identities and actual models are recorded and the report digest matches |
| US2 | T3 retries an interrupted operation or an answer lacks authenticated ownership | the adapter receives an ambiguous completion | the run pauses for reconciliation and neither a repeated effect nor approval is accepted |
| US4 | D1 leaves collision handling open | I answer that names must be unique within the project and request revision | D2 shows the new criterion, what changed and no repeated question about uniqueness |
| US5 | an earlier tab presents D1 after D2 was issued | I answer the obsolete question | D2 remains current and no approval or planning action is accepted |
| US7 | C1 through C3 are approved on H0 and only R1 requires a fix | Planner submits ordered work with checks and undo steps | each criterion is mapped, R1 is required once and advisory R2 is visible outside required work |
| US8 | a task depends on itself, omits R1 or expands scope | Planner attempts to finalize the plan | the prior plan and approved draft survive and implementation remains blocked |

**US3 · Disconnect and retry** — A result delivered after disposal and repeated through a new session is accepted once and correlated with its original attempt. Host-managed corrections count against the same budget. Unknown actual model identity is not shown as verified.

**US6 · Change visibility** — Removing C2 and editing C3 shows the removed and changed IDs before approval. A reopened question does not inherit the old approval.

**US9 · Exact correction coverage** — With scores 8 and 5, a plan omitting the first ID or requiring the second is rejected. A valid plan is accepted in stable prerequisite order and advisory findings stay optional.

**Inputs** — The fields of HostTurn, Draft and Plan. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/adapters/t3/events.ts` with `src/entrypoints/t3.ts` for host turns, `src/application/interview.ts` with `src/application/answer.ts` for drafts, and `src/domain/plan.ts` with `src/application/record-plan.ts` for plans.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
