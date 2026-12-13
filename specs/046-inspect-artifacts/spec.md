# 046 · Inspect linked evidence safely

**Feature branch** `046-inspect-artifacts` · W13a · A16, A17, A21 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run observer, I want to open a report from a visit and trace its parents without executing embedded content.

## User scenarios and testing

### US1 · Inspect linked evidence safely (P1)

**Why first** — The correct evaluation shows its role, revision, input links and verified identity. This is the minimum useful outcome.

**Independent test** — Given a plan and two evaluations exist in different visits, when I follow a link from the final report, verify that the correct evaluation shows its role, revision, input links and verified identity.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a file is replaced, removed or contains an unsafe link, when I open it after access changed, verify that no external action runs and missing, changed or denied evidence is clearly distinguished.

### US3 · Loss of access (P2)

**Independent test** — Revoke authorization after opening the first parent, follow the next link and verify cleared content, no external navigation and no exposed foreign path.

## Functional requirements

- **FR-001** · The run observer must be able to open a report from a visit and trace its parents without executing embedded content.
- **FR-002** · When I follow a link from the final report, the observable result must be that the correct evaluation shows its role, revision, input links and verified identity.
- **FR-003** · Handle the case where a file is replaced, removed or contains an unsafe link. When I open it after access changed, ensure that no external action runs and missing, changed or denied evidence is clearly distinguished.
- **FR-004** · Make the disposition inspectable by the authorized run observer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A revoked reader must not continue seeing content from a previously authorized report when reloading or switching projects.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent loss of access check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No integrity repair by filename substitution or automatic external navigation.

**Key record** — ReportView, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
