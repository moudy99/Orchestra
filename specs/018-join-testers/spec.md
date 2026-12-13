# 018 · Join independent tester reports

**Feature branch** `018-join-testers` · W05b · A10, A14 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a test lead, I want to wait for every selected tester on the same reviewed revision without repeating completed tests.

## User scenarios and testing

### US1 · Join independent tester reports (P1)

**Why first** — Three unique reports produce one validation request after UI finishes. This is the minimum useful outcome.

**Independent test** — Given Functional, UI and Regression are required on H2, when Regression finishes first and Functional delivers twice before UI finishes, verify that three unique reports produce one validation request after UI finishes.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given UI replies for H1 or its assignment is cancelled, when the other two finish on H2, verify that the join names UI as outstanding and neither existing success is discarded.

### US3 · Selective retry (P2)

**Independent test** — Finish two slots, replace the third attempt and deliver old then new completions. Compare preserved sibling hashes and exactly one validation intent.

## Functional requirements

- **FR-001** · The test lead must be able to wait for every selected tester on the same reviewed revision without repeating completed tests.
- **FR-002** · When Regression finishes first and Functional delivers twice before UI finishes, the observable result must be that three unique reports produce one validation request after UI finishes.
- **FR-003** · Handle the case where UI replies for H1 or its assignment is cancelled. When the other two finish on H2, ensure that the join names UI as outstanding and neither existing success is discarded.
- **FR-004** · Make the disposition inspectable by the authorized test lead after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A failed member may be retried independently without replacing completed siblings or treating a late old reply as success.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent selective retry check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Defect evaluation and live test environment setup are separate.

**Key record** — TestGroup, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
