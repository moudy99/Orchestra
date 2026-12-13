# 017 · Route reviewed findings

**Feature branch** `017-score-reviews` · W05a · A06, A09 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a staff engineer, I want to separate required corrections from advisory findings while preserving every decision.

## User scenarios and testing

### US1 · Route reviewed findings (P1)

**Why first** — One batch contains only R2 and R3 in review order and R1 stays visible. This is the minimum useful outcome.

**Independent test** — Given a review contains R1, R2 and R3 on H1, when Staff returns scores 5, 5.1 and 10 in reverse order with reasons, verify that one batch contains only R2 and R3 in review order and R1 stays visible.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a finding is missing, repeated or from another revision, when Staff attempts to clear the review, verify that no correction or tester group opens and the missing evidence is identified.

### US3 · Scoring boundaries (P2)

**Independent test** — Compare scores 0, 5, 5.1, 10, -1 and 11. Require one reason per ID. Verify an explicit empty review separately from an absent review.

## Functional requirements

- **FR-001** · The staff engineer must be able to separate required corrections from advisory findings while preserving every decision.
- **FR-002** · When Staff returns scores 5, 5.1 and 10 in reverse order with reasons, the observable result must be that one batch contains only R2 and R3 in review order and R1 stays visible.
- **FR-003** · Handle the case where a finding is missing, repeated or from another revision. When Staff attempts to clear the review, ensure that no correction or tester group opens and the missing evidence is identified.
- **FR-004** · Make the disposition inspectable by the authorized staff engineer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Only findings strictly above five can require correction. Accept zero and ten, reject values outside that range and never round before comparing.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent scoring boundaries check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Charging budgets and starting testers belong to later work.

**Key record** — Evaluation, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
