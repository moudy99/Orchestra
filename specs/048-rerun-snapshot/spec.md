# 048 · Rerun a historical workflow

**Feature branch** `048-rerun-snapshot` · W13b · A07, A14, A22 · 2026-12-13 · Draft for implementation

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md) · [Decisions](research.md) · [Requirements review](checklists/requirements.md)

As a run owner, I want to choose between resuming paused work, retrying one assignment and starting a new run from an older or latest team.

## User scenarios and testing

### US1 · Rerun a historical workflow (P1)

**Why first** — One linked run uses revision 2 with fresh consent and the original remains immutable. This is the minimum useful outcome.

**Independent test** — Given a completed run references revision 2 and the library now holds revision 4, when I choose rerun from snapshot and confirm a new baseline, verify that one linked run uses revision 2 with fresh consent and the original remains immutable.

### US2 · Protect the previous state (P1)

**Why required** — The same operation must be safe under a conflicting or incomplete input.

**Independent test** — Given a historical permission was revoked or a write remains uncertain, when I choose retry or rerun, verify that the affected option is blocked with a reason and no grant is reused.

### US3 · A deliberate new start (P2)

**Independent test** — Select revision 4, publish revision 5 before confirmation and verify a new comparison is required. Keep the original approval and run untouched.

## Functional requirements

- **FR-001** · The run owner must be able to choose between resuming paused work, retrying one assignment and starting a new run from an older or latest team.
- **FR-002** · When I choose rerun from snapshot and confirm a new baseline, the observable result must be that one linked run uses revision 2 with fresh consent and the original remains immutable.
- **FR-003** · Handle the case where a historical permission was revoked or a write remains uncertain. When I choose retry or rerun, ensure that the affected option is blocked with a reason and no grant is reused.
- **FR-004** · Make the disposition inspectable by the authorized run owner after reopening the evidence. Preserve the original subject and outcome without disclosing unrelated project data.
- **FR-005** · Starting the latest team must show the differences from the selected snapshot before requiring fresh authorization.

## Edge cases and success criteria

- **SC-001** · One controlled US1 run must satisfy every part of FR-002. Check the resulting evidence independently of the initiating action.
- **SC-002** · Run US2 twice against the same starting conditions. Both runs must satisfy FR-003 with zero unintended effects.
- **SC-003** · Compare the original and reopened outcomes for US1 and US2. Both pairs must agree on subject and disposition. No credential or unrelated project content may appear.
- **SC-004** · The independent a deliberate new start check must meet FR-005 on both a fresh fixture and a repeat.

## Assumptions and boundaries

The first release targets a single authorized user in a local T3 Code project. No automated publication authority follows from a role, document or result. No alteration of historical results or reuse of old execution credentials.

**Key record** — RestartChoice, the evidence needed to distinguish the two outcomes above. See the [data model](data-model.md) and [contract](contracts/behavior.md) for design details.
