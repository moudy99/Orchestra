# 045 · Inspect the live Workflow tab

**Feature branch** `045-inspect-workflow` · W13a · A14, A20, A21 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to follow the actual route, see each correction visit and understand which action is still available.

## User scenarios and testing

### US1 · Inspect the live Workflow tab (P1)

**Why first** — Prior evidence stays selected while both views agree on active work, head and remaining limits. This is the minimum useful outcome.

**Independent test** — Given a team returns to Planner twice and two testers are now active, when I select an earlier visit and switch between graph and list, verify that prior evidence stays selected while both views agree on active work, head and remaining limits.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a pause is pending or a tester is missing, when I open the join and request an unavailable action, verify that the blocker names the outstanding assignment and no new action is sent.

### US3 · Stable historic selection (P2)

**Independent test** — Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

## Functional requirements

- **FR-001** · The run owner must be able to follow the actual route, see each correction visit and understand which action is still available.
- **FR-002** · When I select an earlier visit and switch between graph and list, the observable result must be that prior evidence stays selected while both views agree on active work, head and remaining limits.
- **FR-003** · Handle the case where a pause is pending or a tester is missing. When I open the join and request an unavailable action, ensure that the blocker names the outstanding assignment and no new action is sent.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Live activity must not move a user away from an earlier visit they deliberately selected.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent stable historic selection check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No editing the pinned workflow or running commands from a diagram.

**Key record** — VisitView, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
