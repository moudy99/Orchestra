# 039 · Build teams by graph or keyboard

**Feature branch** `039-edit-routes` · W11b · A18, A19, A20 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to connect steps, choose conditions, add parallel testers and define bounded loops using either editing surface.

## User scenarios and testing

### US1 · Build teams by graph or keyboard (P1)

**Why first** — Both documents compile to the same route and keyboard focus stays on the edited step. This is the minimum useful outcome.

**Independent test** — Given a team has a review step and two testers, when I add a score branch, bounded return and joined tests in list and graph views, verify that both documents compile to the same route and keyboard focus stays on the edited step.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given I remove a required edge or connect an unbounded cycle, when I preview and then undo, verify that the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs.

### US3 · Reversible removal (P2)

**Independent test** — Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.

## Functional requirements

- **FR-001** · The workflow author must be able to connect steps, choose conditions, add parallel testers and define bounded loops using either editing surface.
- **FR-002** · When I add a score branch, bounded return and joined tests in list and graph views, the observable result must be that both documents compile to the same route and keyboard focus stays on the edited step.
- **FR-003** · Handle the case where I remove a required edge or connect an unbounded cycle. When I preview and then undo, ensure that the relevant port is highlighted, publishing stays blocked until repaired and undo restores the same IDs.
- **FR-004** · Make the disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Undoing deletion of a connected node must restore its identity, all incident edges and the selected keyboard control.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent reversible removal check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No arbitrary code expressions, automatic graph repair or direct scheduler access.

**Key record** — GraphEdit, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
