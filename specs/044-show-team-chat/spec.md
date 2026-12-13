# 044 · Follow specialists in the original chat

**Feature branch** `044-show-team-chat` · W12b · A03, A04, A21 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a T3 user, I want to see each active specialist and actual model in my conversation and answer the team's current question once.

## User scenarios and testing

### US1 · Follow specialists in the original chat (P1)

**Why first** — The current attempt remains selected and each tester retains its own history and final response. This is the minimum useful outcome.

**Independent test** — Given two testers run while one falls back, when the old model delivers a late message, verify that the current attempt remains selected and each tester retains its own history and final response.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a second tab answers an open question, when I submit the old card or reconnect, verify that the stale action closes without another answer and my scroll and unsent feedback survive.

### US3 · Two surfaces, one answer (P2)

**Independent test** — Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.

## Functional requirements

- **FR-001** · The T3 user must be able to see each active specialist and actual model in my conversation and answer the team's current question once.
- **FR-002** · When the old model delivers a late message, the observable result must be that the current attempt remains selected and each tester retains its own history and final response.
- **FR-003** · Handle the case where a second tab answers an open question. When I submit the old card or reconnect, ensure that the stale action closes without another answer and my scroll and unsent feedback survive.
- **FR-004** · Make the disposition inspectable by the authorized T3 user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Answering in Workflow must close the same pending question in Chat. A delayed Chat response must not reopen the card.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent two surfaces, one answer check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No simulated placement counted as native acceptance and no mutation of the ordinary provider picker.

**Key record** — ChatActivity, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
