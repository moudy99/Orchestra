# 038 · Edit agents and step overrides

**Feature branch** `038-edit-assignments` · W11b · A18, A20 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to name each specialist, edit its system prompt and skills, and choose model alternatives per step.

## User scenarios and testing

### US1 · Edit agents and step overrides (P1)

**Why first** — The scoring binding stays inherited and preview shows the effective instructions for each step. This is the minimum useful outcome.

**Independent test** — Given Staff is assigned to scoring and validation, when I change only the validation model and reorder its alternatives, verify that the scoring binding stays inherited and preview shows the effective instructions for each step.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a skill exceeds the role ceiling or an alternate repeats the primary, when I try to publish, verify that an accessible error points to the affected control and the draft remains editable.

### US3 · Reset inheritance (P2)

**Independent test** — Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.

## Functional requirements

- **FR-001** · The workflow author must be able to name each specialist, edit its system prompt and skills, and choose model alternatives per step.
- **FR-002** · When I change only the validation model and reorder its alternatives, the observable result must be that the scoring binding stays inherited and preview shows the effective instructions for each step.
- **FR-003** · Handle the case where a skill exceeds the role ceiling or an alternate repeats the primary. When I try to publish, ensure that an accessible error points to the affected control and the draft remains editable.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Resetting a step override must restore only that step’s inherited settings without changing the role default or sibling assignments.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent reset inheritance check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No API-key editor and no live role execution in preview.

**Key record** — AssignmentDraft, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
