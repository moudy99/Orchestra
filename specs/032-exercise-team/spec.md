# 032 · Run the Full Team correction journey

**Feature branch** `032-exercise-team` · W09b · A10, A11, A12, A14, A15 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a test lead, I want to coordinate independent testers and return every valid defect through planning, implementation and review.

## User scenarios and testing

### US1 · Run the Full Team correction journey (P1)

**Why first** — One correction produces H3, fresh review and three new reports at H3 before finalization. This is the minimum useful outcome.

**Independent test** — Given H2 passed review and three testers are required, when two testers report one valid bug and one reports a baseline issue, verify that one correction produces H3, fresh review and three new reports at H3 before finalization.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given one tester is missing, an old H2 result arrives or Staff remains uncertain, when the other roles claim success, verify that no terminal success appears and the unresolved evidence is named.

### US3 · One tester is sufficient when selected (P2)

**Independent test** — Replay the journey with one and three testers. Change the library midway. Compare membership, revision counts and final correction totals in both traces.

## Functional requirements

- **FR-001** · The test lead must be able to coordinate independent testers and return every valid defect through planning, implementation and review.
- **FR-002** · When two testers report one valid bug and one reports a baseline issue, the observable result must be that one correction produces H3, fresh review and three new reports at H3 before finalization.
- **FR-003** · Handle the case where one tester is missing, an old H2 result arrives or Staff remains uncertain. When the other roles claim success, ensure that no terminal success appears and the unresolved evidence is named.
- **FR-004** · Make the disposition inspectable by the authorized test lead after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A saved team requiring one tester must complete its join with that tester. A three-tester run must still require its original three members.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent one tester is sufficient when selected check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Fixture integration first. A live pilot and final evidence export are separate.

**Key record** — Journey, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
