# 049 · Preview a redacted run export

**Feature branch** `049-export-evidence` · W13b · A17, A23 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a project owner, I want to inspect exactly which evidence will leave the local run directory before creating a portable copy.

## User scenarios and testing

### US1 · Preview a redacted run export (P1)

**Why first** — The manifest matches the exported bytes and contains only approved relative references. This is the minimum useful outcome.

**Independent test** — Given the selected run has private paths, synthetic tokens and attachments, when I preview and confirm the redacted export, verify that the manifest matches the exported bytes and contains only approved relative references.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a selected report changes after preview or I cancel, when the export would write its destination, verify that no unapproved bundle is created and a new preview is required.

### US3 · Export collision (P2)

**Independent test** — Create a sentinel file after preview, confirm and verify its hash, the absence of a partial bundle and a new destination choice.

## Functional requirements

- **FR-001** · The project owner must be able to inspect exactly which evidence will leave the local run directory before creating a portable copy.
- **FR-002** · When I preview and confirm the redacted export, the observable result must be that the manifest matches the exported bytes and contains only approved relative references.
- **FR-003** · Handle the case where a selected report changes after preview or I cancel. When the export would write its destination, ensure that no unapproved bundle is created and a new preview is required.
- **FR-004** · Make the disposition inspectable by the authorized project owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A destination that appears after confirmation must never be overwritten silently.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent export collision check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No upload, email, external sharing or automated publication.

**Key record** — ExportPreview, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
