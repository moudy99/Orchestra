# 010 · Save immutable handoff evidence

**Feature branch** `010-store-artifacts` · W03a · A06, A16 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a specialist, I want to save a readable report and the exact evidence behind it without overwriting a previous visit.

## User scenarios and testing

### US1 · Save immutable handoff evidence (P1)

**Why first** — Each visit opens its own verified bytes and prior links still work. This is the minimum useful outcome.

**Independent test** — Given two planning visits both produce plan.md, when both finish successfully, verify that each visit opens its own verified bytes and prior links still work.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given the store stops after publishing bytes but before linking them, when the run recovers, verify that unlinked bytes cannot count as complete and matching evidence can be linked once.

### US3 · Orphan recovery (P2)

**Independent test** — Inject interruption after staging, after finalization and after linking. Compare structured and Markdown digests. Hold a conflicting prior file byte-for-byte.

## Functional requirements

- **FR-001** · The specialist must be able to save a readable report and the exact evidence behind it without overwriting a previous visit.
- **FR-002** · When both finish successfully, the observable result must be that each visit opens its own verified bytes and prior links still work.
- **FR-003** · Handle the case where the store stops after publishing bytes but before linking them. When the run recovers, ensure that unlinked bytes cannot count as complete and matching evidence can be linked once.
- **FR-004** · Make the disposition inspectable by the authorized specialist after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · A matching orphan can be recovered only for the same reserved artifact. Different bytes at that location must be preserved for inspection.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent orphan recovery check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. Reading arbitrary user paths, remote storage and report sharing are excluded.

**Key record** — Artifact, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
