# 050 · Remove selected inactive history

**Feature branch** `050-remove-history` · W13b · A16, A23, A25 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project owner, I want to delete eligible local run data while retaining shared evidence, active work and my repository.

## User scenarios and testing

### US1 · Remove selected inactive history (P1)

**Why first** — Only its exclusive owned evidence is removed and the shared artifact still verifies. This is the minimum useful outcome.

**Independent test** — Given an inactive run shares one artifact with an active run, when I confirm removal of the inactive history, verify that only its exclusive owned evidence is removed and the shared artifact still verifies.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a selected run becomes active or a directory is redirected after preview, when I confirm the old selection, verify that cleanup stops before touching protected files and the changed inventory is shown.

### US3 · Cleanup interruption (P2)

**Independent test** — Interrupt after the first deletion, reference a remaining artifact from another run and resume. Verify no deletion of the newly shared file.

## Functional requirements

- **FR-001** · The project owner must be able to delete eligible local run data while retaining shared evidence, active work and my repository.
- **FR-002** · When I confirm removal of the inactive history, the observable result must be that only its exclusive owned evidence is removed and the shared artifact still verifies.
- **FR-003** · Handle the case where a selected run becomes active or a directory is redirected after preview. When I confirm the old selection, ensure that cleanup stops before touching protected files and the changed inventory is shown.
- **FR-004** · Make the disposition inspectable by the authorized project owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Rerunning a partially completed removal must only finish the previously authorized inventory and preserve newly shared evidence.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent cleanup interruption check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No unattended expiry period, workspace deletion or account cleanup.

**Key record** — RemovalIntent, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
