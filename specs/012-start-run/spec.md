# 012 · Freeze a run at submission

**Feature branch** `012-start-run` · W04a · A07, A18 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a developer, I want to start a saved workflow once and retrieve the same run after a lost reply.

## User scenarios and testing

### US1 · Freeze a run at submission (P1)

**Why first** — One run pins revision 3 and H0 with one pending interview. This is the minimum useful outcome.

**Independent test** — Given workflow F has published revision 3 and project P is at H0, when two submissions share one request key and the first reply is lost, verify that one run pins revision 3 and H0 with one pending interview.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the request is retried after F changes, when the original key is reused with different inputs, verify that the original run stays unchanged and a conflict explains why a new key is needed.

### US3 · A deliberate second run (P2)

**Independent test** — Publish revision 4 after revision 3 was accepted. Retry the original and separately submit a new request. Assert two distinct run IDs and no third interview.

## Functional requirements

- **FR-001** · The developer must be able to start a saved workflow once and retrieve the same run after a lost reply.
- **FR-002** · When two submissions share one request key and the first reply is lost, the observable result must be that one run pins revision 3 and H0 with one pending interview.
- **FR-003** · Handle the case where the request is retried after F changes. When the original key is reused with different inputs, ensure that the original run stays unchanged and a conflict explains why a new key is needed.
- **FR-004** · Make the disposition inspectable by the authorized developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A new request key must allow a new run after the original operation settles. The original retry must still return its first revision.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent a deliberate second run check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No real database selection, provider calls or composer controls.

**Key record** — Start, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
