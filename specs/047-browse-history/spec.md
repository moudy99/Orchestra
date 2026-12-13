# 047 · Search and reopen run history

**Feature branch** `047-browse-history` · W13b · A21, A22 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project developer, I want to find a past run by project, date, team, status or text and reopen the exact historical revision.

## User scenarios and testing

### US1 · Search and reopen run history (P1)

**Why first** — Both runs remain reachable once with pinned names and the prior filters restored. This is the minimum useful outcome.

**Independent test** — Given two runs share a timestamp and the team is renamed then archived, when I paginate, open an older run and navigate Back, verify that both runs remain reachable once with pinned names and the prior filters restored.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the project is detached or access is revoked during pagination, when I open an old bookmark, verify that the unavailable state is visible and no other project’s results are shown.

### US3 · Pagination consistency (P2)

**Independent test** — Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.

## Functional requirements

- **FR-001** · The project developer must be able to find a past run by project, date, team, status or text and reopen the exact historical revision.
- **FR-002** · When I paginate, open an older run and navigate Back, the observable result must be that both runs remain reachable once with pinned names and the prior filters restored.
- **FR-003** · Handle the case where the project is detached or access is revoked during pagination. When I open an old bookmark, ensure that the unavailable state is visible and no other project’s results are shown.
- **FR-004** · Make the disposition inspectable by the authorized project developer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Repeated navigation during a simultaneous run update must not expose duplicate or missing historical entries within one listing.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent pagination consistency check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No new run, mutation of an old result or global cross-project search.

**Key record** — HistoryPage, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
