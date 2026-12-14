# 030 · Inspect and rerun run history

**Feature branch** `030-inspect-history` · W13a–W13b · A07, A14, A16, A17, A21, A22 · 2026-12-14 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run observer, project developer and run owner, I want to open a report from a visit and trace its parents without executing embedded content, find a past run and reopen its exact historical revision, and choose between resuming paused work, retrying one assignment and starting a new run from an older or latest team.

## User scenarios and testing

### US1 · Inspect linked evidence safely (P1)

**Why first** — The correct evaluation shows its role, revision, input links and verified identity. This is the minimum useful outcome.

**Independent test** — Given a plan and two evaluations exist in different visits, when I follow a link from the final report, verify that the correct evaluation shows its role, revision, input links and verified identity.

### US2 · Distinguish unavailable evidence (P1)

**Why required** — Each operation must be safe under a conflicting or incomplete input. US5 and US8 apply the same rule.

**Independent test** — Given a file is replaced, removed or contains an unsafe link, when I open it after access changed, verify that no external action runs and missing, changed or denied evidence is clearly distinguished.

### US3 · Loss of access (P2)

**Independent test** — Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.

### US4 · Search and reopen run history (P1)

**Independent test** — Given two runs share a timestamp and the team is renamed then archived, when I paginate, open an older run and navigate Back, verify that both runs remain reachable once with pinned names and the prior filters restored.

### US5 · Hide history after access changes (P1)

**Independent test** — Given the project is detached or access is revoked during pagination, when I open an old bookmark, verify that the unavailable state is visible and no other project’s results are shown.

### US6 · Pagination consistency (P2)

**Independent test** — Insert an update between pages sharing the same timestamp. Check the fixed listing by ID, then refresh and verify updated ordering.

### US7 · Rerun a historical workflow (P1)

**Independent test** — Given a completed run references revision 2 and the library now holds revision 4, when I choose rerun from snapshot and confirm a new baseline, verify that one linked run uses revision 2 with fresh consent and the original remains immutable.

### US8 · Block an unsafe restart (P1)

**Independent test** — Given a historical permission was revoked or a write remains uncertain, when I choose retry or rerun, verify that the affected option is blocked with a reason and no grant is reused.

### US9 · A deliberate new start (P2)

**Independent test** — Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.

## Functional requirements

- **FR-001** · The run observer must be able to open a report from a visit and trace its parents without executing embedded content.
- **FR-002** · When I follow a link from the final report, the correct evaluation must show its role, revision, input links and verified identity.
- **FR-003** · When a file is replaced, removed or contains an unsafe link and I open it after access changed, no external action may run and missing, changed or denied evidence must be clearly distinguished.
- **FR-004** · A revoked reader must not continue seeing content from a previously authorized report when reloading or switching projects.
- **FR-005** · The project developer must be able to find a past run by project, date, team, status or text and reopen the exact historical revision.
- **FR-006** · When I paginate, open an older run and navigate Back, both runs must remain reachable once with pinned names and the prior filters restored.
- **FR-007** · When the project is detached or access is revoked during pagination and I open an old bookmark, the unavailable state must be visible and no other project’s results may be shown.
- **FR-008** · Repeated navigation during a simultaneous run update must not expose duplicate or missing historical entries within one listing.
- **FR-009** · The run owner must be able to choose between resuming paused work, retrying one assignment and starting a new run from an older or latest team.
- **FR-010** · When I choose rerun from snapshot and confirm a new baseline, one linked run must use revision 2 with fresh consent and the original must remain immutable.
- **FR-011** · When a historical permission was revoked or a write remains uncertain and I choose retry or rerun, the affected option must be blocked with a reason and no grant may be reused.
- **FR-012** · Starting the latest team must show the differences from the selected snapshot before requiring fresh authorization.
- **FR-013** · Make each disposition inspectable by the authorized user after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · The independent loss of access check must meet FR-004 on both a fresh fixture and a repeat.
- **SC-004** · One controlled US4 run must satisfy every part of FR-006, checked independently of the initiating action.
- **SC-005** · Run US5 twice against the same starting conditions. Both runs must satisfy FR-007 with zero unintended effects.
- **SC-006** · The independent pagination consistency check must meet FR-008 on both a fresh fixture and a repeat.
- **SC-007** · One controlled US7 run must satisfy every part of FR-010, checked independently of the initiating action.
- **SC-008** · Run US8 twice against the same starting conditions. Both runs must satisfy FR-011 with zero unintended effects.
- **SC-009** · The independent deliberate new start check must meet FR-012 on both a fresh fixture and a repeat.
- **SC-010** · Compare the original and reopened outcomes for US1, US2, US4, US5, US7 and US8. Each pair must agree on subject and disposition. No credential or unrelated project content may appear.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No integrity repair by filename substitution or automatic external navigation. Browsing history starts no new run, mutates no old result and offers no global cross-project search. No alteration of historical results or reuse of old execution credentials.

**Key records** — ReportView, HistoryPage and RestartChoice, the evidence needed to distinguish the accepted and refused outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
