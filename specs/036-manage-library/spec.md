# 036 · Manage saved teams

**Feature branch** `036-manage-library` · W11a · A18, A20, A22 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to create, find, duplicate, rename, archive and restore a workflow without affecting existing runs.

## User scenarios and testing

### US1 · Manage saved teams (P1)

**Why first** — The picker lists one restored copy with the same identity and old runs show their original names. This is the minimum useful outcome.

**Independent test** — Given the built-in Full Team and a private copy exist, when I rename the copy, archive it and restore it, verify that the picker lists one restored copy with the same identity and old runs show their original names.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given another editor publishes first or a trimmed name collides, when I save the stale draft, verify that the current revision survives and I can compare changes or save a separate copy.

### US3 · Restore conflicts (P2)

**Independent test** — Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.

## Functional requirements

- **FR-001** · The workflow author must be able to create, find, duplicate, rename, archive and restore a workflow without affecting existing runs.
- **FR-002** · When I rename the copy, archive it and restore it, the observable result must be that the picker lists one restored copy with the same identity and old runs show their original names.
- **FR-003** · Handle the case where another editor publishes first or a trimmed name collides. When I save the stale draft, ensure that the current revision survives and I can compare changes or save a separate copy.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Restoring an archived team must never replace a newer workflow with the same normalized name.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent restore conflicts check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No cross-project sync or destructive deletion.

**Key record** — LibraryEntry, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
