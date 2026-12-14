# 029 · Follow live runs and configure project defaults

**Feature branch** `029-follow-runs` · W11a, W12b–W13a · A03, A04, A13, A14, A17, A20, A21, A22 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a T3 user, run owner and project owner, I want to see each active specialist and actual model in my conversation and answer the team's current question once, follow the actual route with each correction visit and the actions still available, and choose team defaults and grants separately for each project.

## User scenarios and testing

### US1 · Follow specialists in the original chat (P1)

**Why first** — The current attempt remains selected and each tester retains its own history and final response. This is the minimum useful outcome.

**Independent test** — Given two testers run while one falls back, when the old model delivers a late message, verify FR-002.

### US2 · Close a stale answer (P1)

**Why required** — Each operation must be safe under a conflicting or incomplete input. US5 and US8 apply the same rule.

**Independent test** — Given a second tab answers an open question, when I submit the old card or reconnect, verify FR-003.

### US3 · Two surfaces, one answer (P2)

**Independent test** — Answer on one surface while the other is offline. Reconnect with a previous question event and count one receipt and no forced scroll.

### US4 · Inspect the live Workflow tab (P1)

**Independent test** — Given a team returns to Planner twice and two testers are now active, when I select an earlier visit and switch between graph and list, verify FR-006.

### US5 · Block an unavailable action (P1)

**Independent test** — Given a pause is pending or a tester is missing, when I open the join and request an unavailable action, verify FR-007.

### US6 · Stable historic selection (P2)

**Independent test** — Pin Planner visit one, start Planner visit three and switch graph to list. Check the selected evidence remains on visit one and the current badge shows visit three.

### US7 · Configure team defaults and grants (P1)

**Independent test** — Given projects P and Q use the same saved team, when I change the default and provider order in P, verify FR-010.

### US8 · Stop disclosure after revocation (P1)

**Independent test** — Given a required provider disappears or access is revoked during an active run, when the next action is checked, verify FR-011.

### US9 · Different project, same provider (P2)

**Independent test** — Change only P’s provider order and compare P and Q. Revoke access to P while a send is pending and confirm no new outbound request.

## Functional requirements

- **FR-001** · The T3 user must be able to see each active specialist and actual model in the conversation and answer the team's current question once.
- **FR-002** · When the old model delivers a late message, the current attempt must remain selected and each tester must retain its own history and final response.
- **FR-003** · When a second tab answers an open question and I submit the old card or reconnect, the stale action must close without another answer and my scroll and unsent feedback must survive.
- **FR-004** · Answering in Workflow must close the same pending question in Chat. A delayed Chat response must not reopen the card.
- **FR-005** · The run owner must be able to follow the actual route, see each correction visit and understand which action is still available.
- **FR-006** · When I select an earlier visit and switch between graph and list, prior evidence must stay selected while both views agree on active work, head and remaining limits.
- **FR-007** · When a pause is pending or a tester is missing and I open the join and request an unavailable action, the blocker must name the outstanding assignment and no new action may be sent.
- **FR-008** · Live activity must not move a user away from an earlier visit they deliberately selected.
- **FR-009** · The project owner must be able to choose a default team, model bindings, permission ceilings and budget preferences separately for each project.
- **FR-010** · When I change the default and provider order in P, new P runs must preview the new choices while Q and historical runs retain their original values.
- **FR-011** · When a required provider disappears or access is revoked during an active run and the next action is checked, new disclosure must be prevented and the user must see which binding needs attention.
- **FR-012** · A provider authorized for one project must remain unavailable to another until explicitly approved there.
- **FR-013** · Make each answer, visit and settings disposition inspectable by the authorized user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent two surfaces, one answer check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006, checked independently of the initiating action.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent stable historic selection check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010, checked independently of the initiating action.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent different project, same provider check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No simulated placement counted as native acceptance and no mutation of the ordinary provider picker. No editing the pinned workflow or running commands from a diagram. No account provisioning, plain-text secrets or new retention defaults.

**Key records** — ChatActivity, VisitView and ProjectSettings, the evidence needed to distinguish the accepted and refused outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
