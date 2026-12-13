# 034 · Version an editable team definition

**Feature branch** `034-version-workflows` · W10a · A18, A22 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to duplicate Full Team and change an assignment without changing existing run history.

## User scenarios and testing

### US1 · Version an editable team definition (P1)

**Why first** — The new revision reflects one model override and layout alone preserves execution identity. This is the minimum useful outcome.

**Independent test** — Given the starter contains a Staff role used twice, when I change only its validation assignment and move two nodes, verify that the new revision reflects one model override and layout alone preserves execution identity.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given an imported revision has duplicate IDs, an unknown schema or a missing skill, when I try to publish, verify that the prior version remains runnable and the invalid element is identified.

### US3 · Meaningful revision identity (P2)

**Independent test** — Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

## Functional requirements

- **FR-001** · The workflow author must be able to duplicate Full Team and change an assignment without changing existing run history.
- **FR-002** · When I change only its validation assignment and move two nodes, the observable result must be that the new revision reflects one model override and layout alone preserves execution identity.
- **FR-003** · Handle the case where an imported revision has duplicate IDs, an unknown schema or a missing skill. When I try to publish, ensure that the prior version remains runnable and the invalid element is identified.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A layout-only change must preserve behavior. Changing a prompt, ordered skill or return condition must produce a distinct execution identity.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent meaningful revision identity check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No arbitrary scripts, graphical editor or changing active run bindings.

**Key record** — WorkflowRevision, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
