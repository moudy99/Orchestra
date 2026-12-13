# 008 · Validate specialist reports

**Feature branch** `008-decode-reports` · W02b · A05, A09, A10 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a workflow maintainer, I want to recognize each specialist's output and see a precise rejection when evidence is missing.

## User scenarios and testing

### US1 · Validate specialist reports (P1)

**Why first** — One empty review is accepted and remains distinguishable from no report. This is the minimum useful outcome.

**Independent test** — Given a complete review on H1 with an explicit empty findings list, when the report is submitted, verify that one empty review is accepted and remains distinguishable from no report.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given two results share an issue ID or a score is text, when the batch is submitted, verify that the offending field is identified and zero results from that batch advance.

### US3 · Every report variant (P2)

**Independent test** — Exercise all eight kinds against a valid instance, an unknown property, a missing required field and a nonmatching version. Assert field paths and no partial acceptance.

## Functional requirements

- **FR-001** · The workflow maintainer must be able to recognize each specialist's output and see a precise rejection when evidence is missing.
- **FR-002** · When the report is submitted, the observable result must be that one empty review is accepted and remains distinguishable from no report.
- **FR-003** · Handle the case where two results share an issue ID or a score is text. When the batch is submitted, ensure that the offending field is identified and zero results from that batch advance.
- **FR-004** · Make the disposition inspectable by the authorized workflow maintainer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · An empty review must be explicit. A missing findings collection cannot be read as clearance.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent every report variant check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Source authentication, final routing and file writes are excluded.

**Key record** — Report, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
