# 040 · Recover unfinished editor work

**Feature branch** `040-recover-drafts` · W11b · A18, A20 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to leave a partially built team, restore my draft and preview the route before publishing.

## User scenarios and testing

### US1 · Recover unfinished editor work (P1)

**Why first** — Edit 8 remains dirty and can be restored or discarded explicitly. This is the minimum useful outcome.

**Independent test** — Given a save for edit 7 is in flight, when I make edit 8, receive the earlier reply and reload, verify that edit 8 remains dirty and can be restored or discarded explicitly.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a second window published a new parent while I was editing, when I return using Back and try to publish, verify that a comparison preserves both versions and offers reapplication or a separate copy.

### US3 · Stale save responses (P2)

**Independent test** — Deliver generation 8 success before generation 7 failure. Reopen in a second window and compare the current parent, pending generation and restored selection.

## Functional requirements

- **FR-001** · The workflow author must be able to leave a partially built team, restore my draft and preview the route before publishing.
- **FR-002** · When I make edit 8, receive the earlier reply and reload, the observable result must be that edit 8 remains dirty and can be restored or discarded explicitly.
- **FR-003** · Handle the case where a second window published a new parent while I was editing. When I return using Back and try to publish, ensure that a comparison preserves both versions and offers reapplication or a separate copy.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · An older save failure received after a successful newer save must not make the current draft dirty again.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent stale save responses check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No provider requests or changes to active runs.

**Key record** — EditorDraft, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
