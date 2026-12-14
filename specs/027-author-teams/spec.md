# 027 · Exchange teams and edit agents and routes

**Feature branch** `027-author-teams` · W11a–W11b · A17, A18, A19, A20 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow author, I want to move a workflow definition between projects without transferring credentials or private execution history, name each specialist, edit its system prompt and skills, and choose model alternatives per step, and connect steps, choose conditions, add parallel testers and define bounded loops using either editing surface.

## User scenarios and testing

### US1 · Import and export a portable team (P1)

**Why first** — The draft retains the graph and asset digests while local provider access needs rebinding. This is the minimum useful outcome.

**Independent test** — Given a published team includes custom roles, ordered skills and two fallback models, when I export and import it into a different project, verify FR-002.

### US2 · Protect the previous state (P1)

**Why required** — Each operation must be safe under a conflicting or incomplete input. US5 and US8 apply the same rule.

**Independent test** — Given a package has an unknown version, redirected asset or hidden grant, when I open the import preview, verify FR-003.

### US3 · Portability without authority (P2)

**Independent test** — Export a synthetic credential marker, inspect the sanitized bytes and import twice. Require two explicit draft identities and no active binding until confirmed.

### US4 · Edit agents and step overrides (P1)

**Independent test** — Given Staff is assigned to scoring and validation, when I change only the validation model and reorder its alternatives, verify FR-006.

### US5 · Refuse an invalid assignment (P1)

**Independent test** — Given a skill exceeds the role ceiling or an alternate repeats the primary, when I try to publish, verify FR-007.

### US6 · Reset inheritance (P2)

**Independent test** — Give Staff two different alternates, reset one and compare both resolved plans with the original role. Check keyboard reordering and duplicate rejection.

### US7 · Build teams by graph or keyboard (P1)

**Independent test** — Given a team has a review step and two testers, when I add a score branch, bounded return and joined tests in list and graph views, verify FR-010.

### US8 · Block a broken route (P1)

**Independent test** — Given I remove a required edge or connect an unbounded cycle, when I preview and then undo, verify FR-011.

### US9 · Reversible removal (P2)

**Independent test** — Remove an intermediate decision with two outcomes, undo and compare execution digest and focus. Redo and verify publication remains blocked.

## Functional requirements

- **FR-001** · The workflow author must be able to move a workflow definition between projects without transferring credentials or private execution history.
- **FR-002** · When I export and import it into a different project, the draft must retain the graph and asset digests while local provider access needs rebinding.
- **FR-003** · When a package has an unknown version, redirected asset or hidden grant and I open the import preview, the invalid field must be identified and no existing workflow may change.
- **FR-004** · Importing an identical package twice must not silently replace an existing workflow or reuse its tool grants.
- **FR-005** · The workflow author must be able to name each specialist, edit its system prompt and skills, and choose model alternatives per step.
- **FR-006** · When I change only the validation model and reorder its alternatives, the scoring binding must stay inherited and preview must show the effective instructions for each step.
- **FR-007** · When a skill exceeds the role ceiling or an alternate repeats the primary and I try to publish, an accessible error must point to the affected control and the draft must remain editable.
- **FR-008** · Resetting a step override must restore only that step’s inherited settings without changing the role default or sibling assignments.
- **FR-009** · The workflow author must be able to connect steps, choose conditions, add parallel testers and define bounded loops using either editing surface.
- **FR-010** · When I add a score branch, bounded return and joined tests in list and graph views, both documents must compile to the same route and keyboard focus must stay on the edited step.
- **FR-011** · When I remove a required edge or connect an unbounded cycle, then preview and undo, the relevant port must be highlighted, publishing must stay blocked until repaired and undo must restore the same IDs.
- **FR-012** · Undoing deletion of a connected node must restore its identity, all incident edges and the selected keyboard control.
- **FR-013** · Make each package, assignment and route disposition inspectable by the authorized workflow author after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent portability without authority check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006, checked independently of the initiating action.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent reset inheritance check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010, checked independently of the initiating action.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent reversible removal check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No automatic installation of tools, skills from remote URLs or automatic publication. No API-key editor and no live role execution in preview. No arbitrary code expressions, automatic graph repair or direct scheduler access.

**Key records** — PortableTeam, AssignmentDraft and GraphEdit, the evidence needed to distinguish the accepted and refused outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
