# 052 · Connect a local owner when required

**Feature branch** `052-bridge-local-owner` · W04b · A03, A04, A07, A14, A17, A21 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a Windows maintainer, I want to communicate with the selected per-user runner only through a supported authenticated local channel.

## User scenarios and testing

### US1 · Connect a local owner when required (P1)

**Why first** — The original receipt and missing events are recovered without a second dispatch. This is the minimum useful outcome.

**Independent test** — Given the owner decision selected local execution and a verified T3 bridge exists, when the client reconnects after an accepted command, verify that the original receipt and missing events are recovered without a second dispatch.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a remote peer, unsupported protocol, forged actor or oversized message is presented, when the connection attempts a command, verify that no project data is read and no work is scheduled.

### US3 · Transport fragmentation (P2)

**Independent test** — Send one header in fragments and two complete frames together. Check exact decoded command counts and reject an oversized declared length before allocating the payload.

## Functional requirements

- **FR-001** · The Windows maintainer must be able to communicate with the selected per-user runner only through a supported authenticated local channel.
- **FR-002** · When the client reconnects after an accepted command, the observable result must be that the original receipt and missing events are recovered without a second dispatch.
- **FR-003** · Handle the case where a remote peer, unsupported protocol, forged actor or oversized message is presented. When the connection attempts a command, ensure that no project data is read and no work is scheduled.
- **FR-004** · Make the disposition inspectable by the authorized Windows maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Splitting a valid message across reads must not create multiple commands. A rejected peer must see no private response.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent transport fragmentation check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Conditional work only. Do not introduce an open web listener, second writable journal or new UI shell.

**Key record** — Frame, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
