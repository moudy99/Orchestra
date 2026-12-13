# 014 · Claim and dispatch one assignment

**Feature branch** `014-claim-assignments` · W04b · A03, A08 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run operator, I want to identify the active specialist and distinguish work waiting to send from work with an unknown outcome.

## User scenarios and testing

### US1 · Claim and dispatch one assignment (P1)

**Why first** — One attempt obtains the claim and one provider request is observed. This is the minimum useful outcome.

**Independent test** — Given two workers see pending operation O1, when both try to claim and send it, verify that one attempt obtains the claim and one provider request is observed.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the transport disconnects after submission but before acknowledgement, when another worker takes over, verify that the operation is marked uncertain and zero blind resends occur.

### US3 · Expired ownership (P2)

**Independent test** — Expire a proven unsent claim and grant a replacement. Resume the first worker. Count zero requests from the superseded token and exactly one from its replacement.

## Functional requirements

- **FR-001** · The run operator must be able to identify the active specialist and distinguish work waiting to send from work with an unknown outcome.
- **FR-002** · When both try to claim and send it, the observable result must be that one attempt obtains the claim and one provider request is observed.
- **FR-003** · Handle the case where the transport disconnects after submission but before acknowledgement. When another worker takes over, ensure that the operation is marked uncertain and zero blind resends occur.
- **FR-004** · Make the disposition inspectable by the authorized run operator after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A worker whose claim was replaced cannot send or finalize the replacement worker’s operation.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent expired ownership check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No real T3 dispatch or assumption that transport failure means nothing happened.

**Key record** — Attempt, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
