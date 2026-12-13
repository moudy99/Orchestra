# 051 · Configure team defaults and grants

**Feature branch** `051-configure-project` · W11a · A13, A17, A20, A22 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project owner, I want to choose a default team, model bindings, permission ceilings and budget preferences separately for each project.

## User scenarios and testing

### US1 · Configure team defaults and grants (P1)

**Why first** — New P runs preview the new choices while Q and historical runs retain their original values. This is the minimum useful outcome.

**Independent test** — Given projects P and Q use the same saved team, when I change the default and provider order in P, verify that new P runs preview the new choices while Q and historical runs retain their original values.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a required provider disappears or access is revoked during an active run, when the next action is checked, verify that new disclosure is prevented and the user sees which binding needs attention.

### US3 · Different project, same provider (P2)

**Independent test** — Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.

## Functional requirements

- **FR-001** · The project owner must be able to choose a default team, model bindings, permission ceilings and budget preferences separately for each project.
- **FR-002** · When I change the default and provider order in P, the observable result must be that new P runs preview the new choices while Q and historical runs retain their original values.
- **FR-003** · Handle the case where a required provider disappears or access is revoked during an active run. When the next action is checked, ensure that new disclosure is prevented and the user sees which binding needs attention.
- **FR-004** · Make the disposition inspectable by the authorized project owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A provider authorized for one project must remain unavailable to another until explicitly approved there.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent different project, same provider check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No account provisioning, plain-text secrets or new retention defaults.

**Key record** — ProjectSettings, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
