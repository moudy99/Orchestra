# 028 · Turn approved scope into a plan

**Feature branch** `028-write-plans` · W07b · A04, A06 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a request owner, I want to receive a versioned plan explaining which changes implement each agreed outcome and each required correction.

## User scenarios and testing

### US1 · Turn approved scope into a plan (P1)

**Why first** — Each criterion is mapped, R1 is required once and advisory R2 is visible outside required work. This is the minimum useful outcome.

**Independent test** — Given C1 through C3 are approved on H0 and only R1 requires a fix, when Planner submits ordered work with checks and undo steps, verify that each criterion is mapped, R1 is required once and advisory R2 is visible outside required work.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a task depends on itself, omits R1 or expands scope, when Planner attempts to finalize the plan, verify that the prior plan and approved draft survive and implementation remains blocked.

### US3 · Exact correction coverage (P2)

**Independent test** — Supply scores 8 and 5, omit the first ID or require the second one. Reject both plans. Accept a valid plan in stable prerequisite order.

## Functional requirements

- **FR-001** · The request owner must be able to receive a versioned plan explaining which changes implement each agreed outcome and each required correction.
- **FR-002** · When Planner submits ordered work with checks and undo steps, the observable result must be that each criterion is mapped, R1 is required once and advisory R2 is visible outside required work.
- **FR-003** · Handle the case where a task depends on itself, omits R1 or expands scope. When Planner attempts to finalize the plan, ensure that the prior plan and approved draft survive and implementation remains blocked.
- **FR-004** · Make the disposition inspectable by the authorized request owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · An advisory finding may be visible for context but must not become mandatory implementation work.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent exact correction coverage check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No execution of planned commands, Git edits or automatic user consent.

**Key record** — Plan, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
