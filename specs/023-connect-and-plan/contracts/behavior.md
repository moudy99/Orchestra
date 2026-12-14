# Connection, scope and plan contract · 023-connect-and-plan

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W06a, W07a and W07b. It does not assert a public T3 API. The authoritative rules for `HostTurn.turnRef`, `Draft.criteria` and `Plan.tasks` are in the data model.

**Scenario matrix** — Each user story in the [spec](../spec.md) states its precondition, action and expected observation. US1, US4 and US7 are accepted paths. US2, US5 and US8 are refusals. US3, US6 and US9 check disconnect and retry, change visibility and exact correction coverage.

**Inputs** — The fields of HostTurn, Draft and Plan. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owners** — `src/adapters/t3/events.ts` with `src/entrypoints/t3.ts` for host turns, `src/application/interview.ts` with `src/application/answer.ts` for drafts, and `src/domain/plan.ts` with `src/application/record-plan.ts` for plans.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
