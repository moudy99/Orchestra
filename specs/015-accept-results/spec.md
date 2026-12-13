# 015 · Settle verified work once

**Feature branch** `015-accept-results` · W04b · A05, A08, A10 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run operator, I want to advance only after a correlated result and its required artifacts have both been accepted.

## User scenarios and testing

### US1 · Settle verified work once (P1)

**Why first** — One settlement and one legal next intent exist. This is the minimum useful outcome.

**Independent test** — Given an acknowledged attempt returns complete verified evidence, when the result is delivered twice, verify that one settlement and one legal next intent exist.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a file is missing or cancellation wins while evidence is staged, when the result reaches the commit boundary, verify that no next work opens and staged evidence is recoverable.

### US3 · Receipt after interruption (P2)

**Independent test** — Interrupt immediately after the transition commits. Replay with the same evidence and count one receipt, one artifact link and one next intent.

## Functional requirements

- **FR-001** · The run operator must be able to advance only after a correlated result and its required artifacts have both been accepted.
- **FR-002** · When the result is delivered twice, the observable result must be that one settlement and one legal next intent exist.
- **FR-003** · Handle the case where a file is missing or cancellation wins while evidence is staged. When the result reaches the commit boundary, ensure that no next work opens and staged evidence is recoverable.
- **FR-004** · Make the disposition inspectable by the authorized run operator after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · After acceptance but before notification, a repeated delivery must return its recorded outcome without scheduling more work.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent receipt after interruption check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No UI projections or provider-specific wire handling.

**Key record** — Settlement, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
