# 021 · Account for visits and active time

**Feature branch** `021-budget-work` · W05c · A12, A14 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to see remaining work allowances across pauses, simultaneous tests, retries and restarts.

## User scenarios and testing

### US1 · Account for visits and active time (P1)

**Why first** — The visit counts once and overlapping active time is counted once for the run. This is the minimum useful outcome.

**Independent test** — Given three testers overlap during one test visit, when the run pauses for a human and later resumes, verify that the visit counts once and overlapping active time is counted once for the run.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the next action would start visit 101 or time is exhausted, when a dispatch or fallback is requested, verify that no further work starts and the exhausted allowance is displayed.

### US3 · A precise boundary (P2)

**Independent test** — Use fake time one millisecond before, exactly at and after 30 active step minutes and 240 active run minutes. Include simultaneous tester activity and a human wait.

## Functional requirements

- **FR-001** · The run owner must be able to see remaining work allowances across pauses, simultaneous tests, retries and restarts.
- **FR-002** · When the run pauses for a human and later resumes, the observable result must be that the visit counts once and overlapping active time is counted once for the run.
- **FR-003** · Handle the case where the next action would start visit 101 or time is exhausted. When a dispatch or fallback is requested, ensure that no further work starts and the exhausted allowance is displayed.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · At a starter step or run limit, a new attempt must stop even if a provider was just changed.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent a precise boundary check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No billing estimates, platform timeout changes or forced termination of an unverified writer.

**Key record** — Budget, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
