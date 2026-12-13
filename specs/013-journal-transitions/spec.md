# 013 · Commit ordered state transitions

**Feature branch** `013-journal-transitions` · W04a · A07, A08, A14 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run operator, I want to recover the same decision and pending work after an interrupted update.

## User scenarios and testing

### US1 · Commit ordered state transitions (P1)

**Why first** — Version 5 ends at event 11 with exactly one receipt and action. This is the minimum useful outcome.

**Independent test** — Given a run at version 4 ends at event 9, when one accepted decision emits two events and a pending action, verify that version 5 ends at event 11 with exactly one receipt and action.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given two workers act on version 4 or a write fails midway, when the losing transaction exits, verify that no partial cursor, event, counter or reservation becomes visible.

### US3 · Commit ordering (P2)

**Independent test** — Read from version 4 while the transaction is open, then retry after rollback. Observe either sequence 9 or 11, never an intermediate sequence 10.

## Functional requirements

- **FR-001** · The run operator must be able to recover the same decision and pending work after an interrupted update.
- **FR-002** · When one accepted decision emits two events and a pending action, the observable result must be that version 5 ends at event 11 with exactly one receipt and action.
- **FR-003** · Handle the case where two workers act on version 4 or a write fails midway. When the losing transaction exits, ensure that no partial cursor, event, counter or reservation becomes visible.
- **FR-004** · Make the disposition inspectable by the authorized run operator after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Each accepted change must have a contiguous history. Failed writes must leave no gap visible to a reader.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent commit ordering check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No selected production persistence driver or automatic external effects.

**Key record** — Transition, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
