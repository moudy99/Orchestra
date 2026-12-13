# 009 · Correlate replies to the active attempt

**Feature branch** `009-correlate-results` · W02b · A03, A05, A10 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to tell whether evidence came from the assigned specialist at the expected revision.

## User scenarios and testing

### US1 · Correlate replies to the active attempt (P1)

**Why first** — One result is eligible for acceptance and the second delivery returns the existing disposition. This is the minimum useful outcome.

**Independent test** — Given attempt A2 is bound to thread T2 and H2 with input digest D, when its result event E7 arrives twice, verify that one result is eligible for acceptance and the second delivery returns the existing disposition.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given A1 was superseded or a parent digest differs, when a valid-looking reply for H1 arrives, verify that it is classified as stale with zero progress on H2.

### US3 · Conflicting redelivery (P2)

**Independent test** — Replay E7 from a different trusted source, then reuse the original key with changed bytes. Verify source isolation and an immutable original digest.

## Functional requirements

- **FR-001** · The run owner must be able to tell whether evidence came from the assigned specialist at the expected revision.
- **FR-002** · When its result event E7 arrives twice, the observable result must be that one result is eligible for acceptance and the second delivery returns the existing disposition.
- **FR-003** · Handle the case where A1 was superseded or a parent digest differs. When a valid-looking reply for H1 arrives, ensure that it is classified as stale with zero progress on H2.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Treat a changed reply under the same source event identity as a conflict. Never replace the original evidence.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent conflicting redelivery check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No new scheduler, subscriptions or live provider requests.

**Key record** — Delivery, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
