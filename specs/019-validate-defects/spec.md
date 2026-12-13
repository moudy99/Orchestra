# 019 · Adjudicate tester defects

**Feature branch** `019-validate-defects` · W05b · A11, A12 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a staff engineer, I want to combine duplicate reports without losing provenance and route every valid defect back to planning.

## User scenarios and testing

### US1 · Adjudicate tester defects (P1)

**Why first** — One required defect references both reproductions and the rejection retains its rationale. This is the minimum useful outcome.

**Independent test** — Given Functional and UI identify one stale save and Regression identifies a baseline issue, when Staff validates the stale save and rejects the baseline issue with evidence, verify that one required defect references both reproductions and the rejection retains its rationale.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given two possible matches disagree or a defect has no decision, when Staff submits the batch, verify that the ambiguous items stay unresolved and completion is blocked.

### US3 · Reproduction lineage (P2)

**Independent test** — Compare matching titles on different criteria and two titles for one verified reproduction. Retain all three original references and the correct number of canonical issues.

## Functional requirements

- **FR-001** · The staff engineer must be able to combine duplicate reports without losing provenance and route every valid defect back to planning.
- **FR-002** · When Staff validates the stale save and rejects the baseline issue with evidence, the observable result must be that one required defect references both reproductions and the rejection retains its rationale.
- **FR-003** · Handle the case where two possible matches disagree or a defect has no decision. When Staff submits the batch, ensure that the ambiguous items stay unresolved and completion is blocked.
- **FR-004** · Make the disposition inspectable by the authorized staff engineer after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A valid low-impact defect must return to planning. A similar title alone must never merge two distinct reproductions.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent reproduction lineage check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No new severity threshold for defects and no implicit human override.

**Key record** — Defect, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
