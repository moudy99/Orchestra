# 026 · Version, compile and manage team definitions

**Feature branch** `026-define-teams` · W10a–W11a · A18, A19, A20, A22 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to duplicate Full Team and change an assignment without changing existing run history, define branches, repeated steps and parallel testers with precise errors before starting, and create, find, duplicate, rename, archive and restore a workflow without affecting existing runs.

## User scenarios and testing

### US1 · Version an editable team definition (P1)

**Why first** — The new revision reflects one model override and layout alone preserves execution identity. This is the minimum useful outcome.

**Independent test** — Given the starter contains a Staff role used twice, when I change only its validation assignment and move two nodes, verify FR-002.

### US2 · Refuse an invalid revision (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given an imported revision has duplicate IDs, an unknown schema or a missing skill, when I try to publish, verify FR-003.

### US3 · Meaningful revision identity (P2)

**Independent test** — Copy the starter, translate every node and reorder serialized keys. Compare the digest before and after each independent semantic edit.

### US4 · Compile safe decisions and loops (P1)

**Independent test** — Given a graph has approval, a review return with a finite budget and an exact tester join, when I validate it, verify FR-006.

### US5 · Refuse an unsafe graph (P1)

**Why required** — Validation must be safe under a conflicting or incomplete graph.

**Independent test** — Given a return bypasses its counter, an input exists on only one branch or two writers overlap, when I validate the graph, verify FR-007.

### US6 · Counter bypass (P2)

**Independent test** — Construct an alternate route around the charged return and a branch where its input is absent. Assert diagnostics for the bypass and the exact consumer port.

### US7 · Manage saved teams (P1)

**Independent test** — Given the built-in Full Team and a private copy exist, when I rename the copy, archive it and restore it, verify FR-010.

### US8 · Protect a saved team (P1)

**Why required** — Saving must be safe under a conflicting or incomplete draft.

**Independent test** — Given another editor publishes first or a trimmed name collides, when I save the stale draft, verify FR-011.

### US9 · Restore conflicts (P2)

**Independent test** — Archive one workflow, reuse its name, then restore. Require a new name or explicit cancellation. Check both revision histories and unchanged run links.

## Functional requirements

- **FR-001** · The workflow author must be able to duplicate Full Team and change an assignment without changing existing run history.
- **FR-002** · When I change only the validation assignment and move two nodes, the new revision must reflect one model override and layout alone must preserve execution identity.
- **FR-003** · When an imported revision has duplicate IDs, an unknown schema or a missing skill and I try to publish, the prior version must remain runnable and the invalid element must be identified.
- **FR-004** · A layout-only change must preserve behavior. Changing a prompt, ordered skill or return condition must produce a distinct execution identity.
- **FR-005** · The workflow author must be able to define branches, repeated steps and parallel testers with precise errors before starting.
- **FR-006** · When I validate a graph, one deterministic route must exist for every declared outcome and all successful paths must include the required gates.
- **FR-007** · When a return bypasses its counter, an input exists on only one branch or two writers overlap and I validate the graph, publication must fail and identify each affected node, port or edge.
- **FR-008** · A loop with two ways back must be rejected when only one return consumes an allowance.
- **FR-009** · The workflow author must be able to create, find, duplicate, rename, archive and restore a workflow without affecting existing runs.
- **FR-010** · When I rename the copy, archive it and restore it, the picker must list one restored copy with the same identity and old runs must show their original names.
- **FR-011** · When another editor publishes first or a trimmed name collides and I save the stale draft, the current revision must survive and I must be able to compare changes or save a separate copy.
- **FR-012** · Restoring an archived team must never replace a newer workflow with the same normalized name.
- **FR-013** · Make each revision, compilation and library disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent meaningful revision identity check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006, checked independently of the initiating action.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent counter bypass check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010, checked independently of the initiating action.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent restore conflicts check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No arbitrary scripts, graphical editor or changing active run bindings. No specialized host scheduler and no canvas coordinates in routing decisions. No cross-project sync or destructive deletion.

**Key records** — WorkflowRevision, CompiledGraph and LibraryEntry, the evidence needed to distinguish the outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
