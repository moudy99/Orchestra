# 022 · Resolve role permissions and prompts

**Feature branch** `022-bind-roles` · W06a · A03, A17 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to inspect a role's instructions, skills, effective tools and model destination before sending any data.

## User scenarios and testing

### US1 · Resolve role permissions and prompts (P1)

**Why first** — Each assignment displays its own effective model, prompt source and allowed tools. This is the minimum useful outcome.

**Independent test** — Given Staff has different assignments for scoring and validation, when the owner selects separate models and ordered skills, verify that each assignment displays its own effective model, prompt source and allowed tools.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the host cannot deliver the system prompt or a skill requests a forbidden tool, when the role is checked, verify that the unmet capability is visible and no project context is sent.

### US3 · Step isolation (P2)

**Independent test** — Reorder validation skills and compare the effective role digests. Require the scoring digest to stay fixed and reject a missing system channel.

## Functional requirements

- **FR-001** · The workflow author must be able to inspect a role's instructions, skills, effective tools and model destination before sending any data.
- **FR-002** · When the owner selects separate models and ordered skills, the observable result must be that each assignment displays its own effective model, prompt source and allowed tools.
- **FR-003** · Handle the case where the host cannot deliver the system prompt or a skill requests a forbidden tool. When the role is checked, ensure that the unmet capability is visible and no project context is sent.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Changing the validation assignment must not change the scoring assignment or grant either of them additional tools.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent step isolation check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No credential storage, live provider invocation or fallback dispatch.

**Key record** — Binding, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
