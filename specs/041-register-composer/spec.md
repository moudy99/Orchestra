# 041 · Register Orchestra beside the model picker

**Feature branch** `041-register-composer` · W12a · A01, A02, A20 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a T3 user, I want to toggle Orchestra in the original T3 composer and return from workflow selection without losing my draft.

## User scenarios and testing

### US1 · Register Orchestra beside the model picker (P1)

**Why first** — One action is present and the original text, focus, attachments and model survive. This is the minimum useful outcome.

**Independent test** — Given an existing thread contains text, attachments and a chosen model, when I open Orchestra, choose Full Team or create a flow, then switch it off, verify that one action is present and the original text, focus, attachments and model survive.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the host build changes or registration is unsupported, when I reopen an existing and a new thread, verify that ordinary chat still works and no alternate frontend is installed.

### US3 · Project switch (P2)

**Independent test** — Change projects while the picker is open, then return. Count one registration, no stale submission and the original draft and model intact.

## Functional requirements

- **FR-001** · The T3 user must be able to toggle Orchestra in the original T3 composer and return from workflow selection without losing my draft.
- **FR-002** · When I open Orchestra, choose Full Team or create a flow, then switch it off, the observable result must be that one action is present and the original text, focus, attachments and model survive.
- **FR-003** · Handle the case where the host build changes or registration is unsupported. When I reopen an existing and a new thread, ensure that ordinary chat still works and no alternate frontend is installed.
- **FR-004** · Make the disposition inspectable by the authorized T3 user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Opting into Orchestra for one thread must not silently activate it in another project or intercept ordinary chat there.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent project switch check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No DOM injection, host patch, overlay, automatic frontend replacement or provider-only simulation of the button.

**Key record** — Contribution, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
