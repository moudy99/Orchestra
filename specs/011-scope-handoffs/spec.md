# 011 · Restrict each agent's handoff

**Feature branch** `011-scope-handoffs` · W03b · A06, A16, A17 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project owner, I want to see exactly which approved evidence a specialist can read before work begins.

## User scenarios and testing

### US1 · Restrict each agent's handoff (P1)

**Why first** — Only R1 is required work and the shared scope digest matches the approved draft. This is the minimum useful outcome.

**Independent test** — Given a correction includes R1 scored 8 and advisory R2 scored 5, when Planner requests its assigned inputs, verify that only R1 is required work and the shared scope digest matches the approved draft.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a permitted filename points outside the run or the parent digest changed, when the specialist requests it, verify that zero external bytes are returned and the run identifies the broken reference.

### US3 · Revoked access (P2)

**Independent test** — Prepare a valid manifest, revoke its destination before opening it and count zero returned bytes. Test a directory junction as a separate denial.

## Functional requirements

- **FR-001** · The project owner must be able to see exactly which approved evidence a specialist can read before work begins.
- **FR-002** · When Planner requests its assigned inputs, the observable result must be that only R1 is required work and the shared scope digest matches the approved draft.
- **FR-003** · Handle the case where a permitted filename points outside the run or the parent digest changed. When the specialist requests it, ensure that zero external bytes are returned and the run identifies the broken reference.
- **FR-004** · Make the disposition inspectable by the authorized project owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Changing an allowed destination must trigger a new permission decision even when the input reports have not changed.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent revoked access check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No ambient repository access, provider dispatch or permission expansion.

**Key record** — Handoff, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
